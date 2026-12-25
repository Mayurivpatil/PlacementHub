const db = require('../config/db');

const formatDate = (value) => {
    if (value instanceof Date) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    return String(value).slice(0, 10);
};

const formatTime = (value) => String(value).slice(0, 5);

const isValidDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

// @desc    Schedule or Reschedule an interview
// @route   POST /api/interviews/schedule
// @access  Private (Company or Admin)
exports.scheduleInterview = async (req, res) => {
    const { application_id, interview_date, interview_time, interview_mode, meeting_link, venue } = req.body;

    if (!application_id || !interview_date || !interview_time || !interview_mode) {
        return res.status(400).json({ message: 'Please provide all required interview details.' });
    }

    const [hours, minutes] = String(interview_time).split(':').map(Number);
    if (!isValidDate(interview_date) ||
        !/^\d{2}:\d{2}$/.test(interview_time) ||
        hours > 23 ||
        minutes > 59 ||
        !['Online', 'Offline'].includes(interview_mode)) {
        return res.status(400).json({ message: 'Please provide a valid date, time, and interview mode.' });
    }

    if (interview_date < formatDate(new Date())) {
        return res.status(400).json({ message: 'Interview date cannot be in the past.' });
    }

    if (interview_mode === 'Online' && !meeting_link) {
        return res.status(400).json({ message: 'A meeting link is required for online interviews.' });
    }

    if (interview_mode === 'Offline' && !venue) {
        return res.status(400).json({ message: 'A venue is required for in-person interviews.' });
    }

    if (interview_mode === 'Online') {
        try {
            const meetingUrl = new URL(meeting_link);
            if (!['http:', 'https:'].includes(meetingUrl.protocol)) {
                return res.status(400).json({ message: 'Meeting link must use HTTP or HTTPS.' });
            }
        } catch {
            return res.status(400).json({ message: 'Please provide a valid meeting link.' });
        }
    }

    let connection;
    let transactionStarted = false;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;

        const [app] = await connection.query(
            `SELECT a.id, c.user_id AS company_user_id
             FROM applications a
             JOIN placement_drives pd ON pd.id = a.drive_id
             JOIN companies c ON c.id = pd.company_id
             WHERE a.id = ?
             FOR UPDATE`,
            [application_id]
        );
        if (app.length === 0 ||
            (req.user.role === 'Company' && Number(app[0].company_user_id) !== Number(req.user.id))) {
            await connection.rollback();
            transactionStarted = false;
            return res.status(404).json({ message: 'Application record not found.' });
        }

        const [existing] = await connection.query(
            `SELECT interview_date, interview_time, interview_mode, meeting_link, venue
             FROM interviews
             WHERE application_id = ?
             FOR UPDATE`,
            [application_id]
        );

        if (existing.length > 0) {
            const old = existing[0];
            const scheduleChanged =
                formatDate(old.interview_date) !== interview_date ||
                formatTime(old.interview_time) !== interview_time ||
                old.interview_mode !== interview_mode ||
                (old.meeting_link || null) !== (meeting_link || null) ||
                (old.venue || null) !== (venue || null);

            if (scheduleChanged) {
                await connection.query(
                    `INSERT INTO interview_history
                        (application_id, old_date, old_time, old_mode, old_meeting_link, old_venue)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [application_id, old.interview_date, old.interview_time, old.interview_mode, old.meeting_link, old.venue]
                );
            }
        }

        await connection.query(
            `INSERT INTO interviews (application_id, interview_date, interview_time, interview_mode, meeting_link, venue) 
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                interview_date = VALUES(interview_date),
                interview_time = VALUES(interview_time),
                interview_mode = VALUES(interview_mode),
                meeting_link   = VALUES(meeting_link),
                venue          = VALUES(venue)`,
            [
                application_id,
                interview_date,
                interview_time,
                interview_mode,
                meeting_link || null,
                venue || null
            ]
        );

        await connection.query("UPDATE applications SET status = 'Interview Scheduled' WHERE id = ?", [application_id]);
        await connection.commit();
        transactionStarted = false;

        res.status(200).json({ message: 'Interview slot processed and changes archived successfully!' });
    } catch (error) {
        if (transactionStarted && connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Failed to roll back interview schedule transaction:', rollbackError);
            }
        }
        console.error('Error in scheduleInterview transaction:', error);
        res.status(500).json({ message: 'Server error while scheduling interview.' });
    } finally {
        if (connection) connection.release();
    }
};

// @desc    Get upcoming interviews for logged-in student 
// @route   GET /api/interviews/my-schedule
// @access  Private (Student only)
exports.getStudentSchedule = async (req, res) => {
    try {
        const [student] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
        if (student.length === 0) {
            return res.status(404).json({ message: 'Student profile mismatch.' });
        }

        // Selected i.venue option column back out to feed client dashboard
        const [schedule] = await db.query(
            `SELECT i.id AS interview_id, i.interview_date, i.interview_time, i.interview_mode, i.meeting_link, i.venue,
                    pd.job_role, c.company_name
             FROM interviews i
             JOIN applications a ON i.application_id = a.id
             JOIN placement_drives pd ON a.drive_id = pd.id
             JOIN companies c ON pd.company_id = c.id
             WHERE a.student_id = ?
               AND i.interview_date >= CURDATE()  /* Only fetch upcoming interviews */
             ORDER BY i.interview_date ASC, i.interview_time ASC`,
            [student[0].id]
        );

        res.status(200).json(schedule);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error retrieving your interview schedule.' });
    }
};

// // @desc   Shows rescheduled interviews.
// // @route   GET /api/interviews/my-history
// // @access  Private (Student only)
exports.getStudentHistoryLogs = async (req, res) => {
    try {
        const [student] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
        if (student.length === 0) {
            return res.status(404).json({ message: 'Student profile mismatch.' });
        }

        const [historyLogs] = await db.query(
            `SELECT h.id, h.old_date, h.old_time, h.old_mode, h.rescheduled_at,
                    pd.job_role, c.company_name
             FROM interview_history h
             JOIN applications a ON h.application_id = a.id
             JOIN placement_drives pd ON a.drive_id = pd.id
             JOIN companies c ON pd.company_id = c.id
             WHERE a.student_id = ?
             ORDER BY h.rescheduled_at DESC`,
            [student[0].id]
        );

        res.status(200).json(historyLogs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error retrieving your timeline log history.' });
    }
};