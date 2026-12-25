import { useCallback, useEffect, useState } from "react";
import API from "../api";
import ActiveDrivesTab from "../components/dashboard/ActiveDrivesTab";
import PostDriveTab from "../components/dashboard/PostDriveTab";
import ProfileTab from "../components/dashboard/ProfileTab";
import ScheduleModal from "../components/dashboard/ScheduleModal";
import StudentDetailsModal from "../components/dashboard/StudentDetailsModal";

const CompanyDashboard = () => {
  const [activeTab, setActiveTab] = useState("drives");
  const [companyProfile, setCompanyProfile] = useState(null);
  const [myDrives, setMyDrives] = useState([]);
  const [selectedDriveApplicants, setSelectedDriveApplicants] = useState([]);
  const [expandedDriveId, setExpandedDriveId] = useState(null);

  // Scheduling Modal State
  const [schedulingApplicant, setSchedulingApplicant] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    interview_date: "",
    interview_time: "",
    interview_mode: "Online",
    meeting_link: "",
    venue: "", 
  });
  const [modalLoading, setModalLoading] = useState(false);

  // Student Profile View Sheet State
  const [viewingStudentDetails, setViewingStudentDetails] = useState(null);

  // Form States
  const [profileForm, setProfileForm] = useState({
    company_name: "",
    website: "",
    description: "",
  });

  const [driveForm, setDriveForm] = useState({
    job_role: "",
    salaryPackage: "",
    eligibility_cgpa: "",
    location: "",
    last_date: "",
    drive_date: "",
    description: "",
  });

  const [message, setMessage] = useState({ text: "", isError: false });

  const triggerNotification = (text, isError = false) => {
    setMessage({ text, isError });
    setTimeout(() => {
      setMessage({ text: "", isError: false });
    }, 4000);
  };

  const fetchCompanyProfile = useCallback(async () => {
    const res = await API.get("/company/profile");
    return res.data.profile;
  }, []);

  const fetchOurDrives = useCallback(async () => {
    const res = await API.get("/drives");
    return res.data;
  }, []);

  const applyCompanyProfile = useCallback((profile) => {
    if (!profile) return;
    setCompanyProfile(profile);
    setProfileForm({
      company_name: profile.company_name || "",
      website: profile.website || "",
      description: profile.description || "",
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetchCompanyProfile()
      .then((profile) => {
        if (active) applyCompanyProfile(profile);
      })
      .catch((err) => console.error("Profile fetch error", err));
    fetchOurDrives()
      .then((drives) => {
        if (active) setMyDrives(drives);
      })
      .catch((err) => console.error("Drives fetch error", err));
    return () => {
      active = false;
    };
  }, [fetchCompanyProfile, fetchOurDrives, applyCompanyProfile]);

  const fetchApplicantsForDrive = async (driveId) => {
    try {
      if (expandedDriveId === driveId) {
        setExpandedDriveId(null);
        setSelectedDriveApplicants([]);
        return;
      }
      const res = await API.get(`/applications/drive/${driveId}`);
      setSelectedDriveApplicants(res.data);
      setExpandedDriveId(driveId);
    } catch (err) {
      console.error("Error fetching applicants", err);
      setSelectedDriveApplicants([]);
    }
  };

  const handleStatusUpdate = async (applicationId, nextStatus) => {
    try {
      //  Ensure this path targets applications instead of interviews:
      await API.put(`/applications/status/${applicationId}`, {
        status: nextStatus,
      });

      triggerNotification(
        `Applicant stage updated successfully to "${nextStatus}"!`,
        false,
      );

      setSelectedDriveApplicants((prev) =>
        prev.map((app) =>
          app.id === applicationId || app.application_id === applicationId
            ? {
                ...app,
                status: nextStatus === "Selected" ? "Placed" : nextStatus,
              }
            : app,
        ),
      );
    } catch (err) {
      console.error(
        "Status update error trace:",
        err.response?.data || err.message,
      );
      triggerNotification(
        "Failed to update candidate status.",
        true,
      );
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    const appId =
      schedulingApplicant?.application_id || schedulingApplicant?.id;

    if (!interviewForm.interview_date || !interviewForm.interview_time) {
      triggerNotification(
        "Please fill out complete appointment slot.",
        true,
      );
      return;
    }

    setModalLoading(true);
    try {
      await API.post("/interviews/schedule", {
        application_id: appId,
        interview_date: interviewForm.interview_date,
        interview_time: interviewForm.interview_time,
        interview_mode: interviewForm.interview_mode,
        meeting_link:
          interviewForm.interview_mode === "Online"
            ? interviewForm.meeting_link
            : null,
        venue:
          interviewForm.interview_mode === "Offline"
            ? interviewForm.venue
            : null,
      });

      triggerNotification(
        `Interview slotted successfully for ${schedulingApplicant.student_name}!`,
        false,
      );

      setSelectedDriveApplicants((prev) =>
        prev.map((app) =>
          app.application_id === appId || app.id === appId
            ? {
                ...app,
                status: "Interview Scheduled",
                application_status: "Interview Scheduled",
                interview_date: interviewForm.interview_date,
                interview_time: interviewForm.interview_time,
                interview_mode: interviewForm.interview_mode,
                meeting_link:
                  interviewForm.interview_mode === "Online"
                    ? interviewForm.meeting_link
                    : null,
                venue:
                  interviewForm.interview_mode === "Offline"
                    ? interviewForm.venue
                    : null,
              }
            : app,
        ),
      );
      setSchedulingApplicant(null);
      
      // Reset the venue back to an empty string cleanly upon modal exit
      setInterviewForm({
        interview_date: "",
        interview_time: "",
        interview_mode: "Online",
        meeting_link: "",
        venue: "",
      });
    } catch (err) {
      console.error(err);
      triggerNotification(
        err.response?.data?.message ||
          "Failed to commit interview allocation details.",
        true,
      );
    } finally {
      setModalLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.put("/company/profile", profileForm);
      triggerNotification(
        "Recruiter profile updated successfully!",
        false,
      );
      fetchCompanyProfile()
        .then(applyCompanyProfile)
        .catch((err) => console.error("Profile fetch error", err));
    } catch {
      triggerNotification(
        "Failed to record corporate identity.",
        true,
      );
    }
  };

  const handleCreateDrive = async (e) => {
    e.preventDefault();
    const payload = {
      job_role: driveForm.job_role,
      salaryPackage: driveForm.salaryPackage, 
      location: driveForm.location || "Remote",
      eligibility_cgpa: parseFloat(driveForm.eligibility_cgpa) || 0,
      last_date: driveForm.last_date,
      drive_date: driveForm.drive_date || driveForm.last_date,
      description: driveForm.description,
    };

    if (
      !payload.job_role ||
      !payload.salaryPackage ||
      !payload.description ||
      payload.eligibility_cgpa <= 0 ||
      !payload.last_date
    ) {
      triggerNotification(
        "❌ Validation Error: Please fill in all required fields accurately.",
        true,
      );
      return;
    }

    try {
      await API.post("/drives", payload);
      triggerNotification(
        "🎉 New recruitment drive published live to student feeds!",
        false,
      );
      // Reset form state cleanly
      setDriveForm({
        job_role: "",
        salaryPackage: "",
        eligibility_cgpa: "",
        location: "",
        last_date: "",
        drive_date: "",
        description: "",
      });
      fetchOurDrives()
        .then(setMyDrives)
        .catch((err) => console.error("Drives fetch error", err));
      setActiveTab("drives");
    } catch (err) {
      const backendErrorMessage =
        err.response?.data?.message || err.response?.data?.error;
      triggerNotification(
        backendErrorMessage ||
          "Server validation rejected the submission format.",
        true,
      );
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="sticky top-0 z-30 border-b border-white/80 bg-white/75 shadow-panel backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-screen-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-linear-to-br from-deep-space-blue-600 to-dark-teal-600 text-lg font-black text-white shadow-lg shadow-deep-space-blue-600/20">
              P
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-thistle-950">
                PlacementHub
              </h1>
              <p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-lilac-ash-500 sm:block">
                Recruiter workspace
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 sm:flex">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-dark-teal-100 text-sm font-black text-dark-teal-800">
                {(localStorage.getItem("name") || "R").trim().charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-lilac-ash-500">
                  Recruiter
                </p>
                <span className="text-sm font-semibold text-thistle-800">
                  {localStorage.getItem("name") || "Recruiter"}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-thistle-200 bg-thistle-50 px-4 py-2 text-sm font-bold text-thistle-800 transition hover:bg-thistle-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-thistle-600"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-screen-2xl grow grid-cols-1 gap-6 px-4 py-5 sm:px-6 sm:py-8 md:grid-cols-[220px_minmax(0,1fr)] lg:px-8 xl:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="h-fit rounded-3xl border border-white/80 bg-white/75 p-3 shadow-panel backdrop-blur-xl md:sticky md:top-24">
          <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-lilac-ash-500">
            Workspace
          </p>
          <nav aria-label="Recruiter dashboard" className="flex gap-1.5 overflow-x-auto md:flex-col">
          <button
            type="button"
            aria-pressed={activeTab === "drives"}
            onClick={() => setActiveTab("drives")}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition md:w-full ${activeTab === "drives" ? "bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20" : "text-thistle-700 hover:bg-dark-teal-50 hover:text-deep-space-blue-800"}`}
          >
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-lg text-base ${activeTab === "drives" ? "bg-white/15" : "bg-white"}`}>▣</span>
            <span className="whitespace-nowrap">Active Drives ({myDrives.length})</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "new-drive"}
            onClick={() => setActiveTab("new-drive")}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition md:w-full ${activeTab === "new-drive" ? "bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20" : "text-thistle-700 hover:bg-dark-teal-50 hover:text-deep-space-blue-800"}`}
          >
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-lg text-base ${activeTab === "new-drive" ? "bg-white/15" : "bg-white"}`}>＋</span>
            <span className="whitespace-nowrap">Post New Job Drive</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "profile"}
            onClick={() => setActiveTab("profile")}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition md:w-full ${activeTab === "profile" ? "bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20" : "text-thistle-700 hover:bg-dark-teal-50 hover:text-deep-space-blue-800"}`}
          >
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-lg text-base ${activeTab === "profile" ? "bg-white/15" : "bg-white"}`}>⌂</span>
            <span className="whitespace-nowrap">Company Profile</span>
          </button>
          </nav>
        </aside>

        <div className="min-w-0 space-y-6">
          <section className="relative isolate overflow-hidden rounded-3xl bg-linear-to-r from-deep-space-blue-700 via-deep-space-blue-600 to-dark-teal-600 p-6 text-white shadow-panel sm:p-8">
            <div aria-hidden="true" className="absolute -right-10 -top-28 h-72 w-72 rounded-full border-[36px] border-white/10"></div>
            <div aria-hidden="true" className="absolute -bottom-24 right-1/4 h-48 w-48 rounded-full bg-thistle-300/15 blur-2xl"></div>
            <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="max-w-2xl">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-dark-teal-100">
                  Recruiter dashboard
                </p>
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                  Build your next great team.
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                  Publish opportunities, review applicants, and keep every hiring stage moving.
                </p>
              </div>
              <div className="hidden min-w-44 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur sm:block">
                <p className="text-xs font-semibold text-white/70">Live opportunities</p>
                <p className="mt-1 text-2xl font-black">{myDrives.length}</p>
              </div>
            </div>
          </section>

          {message.text && (
            <div
              role="status"
              className={`rounded-2xl p-4 text-sm font-medium shadow-sm ${message.isError ? "border border-thistle-200 bg-thistle-50 text-thistle-900" : "border border-dark-teal-200 bg-dark-teal-50 text-dark-teal-900"}`}
            >
              {message.text}
            </div>
          )}

          {activeTab === "drives" && (
            <ActiveDrivesTab
              myDrives={myDrives}
              expandedDriveId={expandedDriveId}
              onFetchApplicants={fetchApplicantsForDrive}
              selectedDriveApplicants={selectedDriveApplicants}
              onStatusUpdate={handleStatusUpdate}
              onOpenScheduleModal={setSchedulingApplicant}
              onOpenDetailsModal={setViewingStudentDetails}
            />
          )}

          {activeTab === "new-drive" && (
            <PostDriveTab
              driveForm={driveForm}
              setDriveForm={setDriveForm}
              onSubmit={handleCreateDrive}
            />
          )}

          {activeTab === "profile" && (
            <ProfileTab
              profileForm={profileForm}
              setProfileForm={setProfileForm}
              contactEmail={companyProfile?.email || ""}
              onSubmit={handleProfileSubmit}
            />
          )}
        </div>
      </main>

      {/* Modal Overlay Management */}
      <ScheduleModal
        schedulingApplicant={schedulingApplicant}
        interviewForm={interviewForm}
        setInterviewForm={setInterviewForm}
        modalLoading={modalLoading}
        onClose={() => setSchedulingApplicant(null)}
        onSubmit={handleScheduleSubmit}
      />

      {/* Renders when a row's "View Details" action fires */}
      <StudentDetailsModal
        student={viewingStudentDetails}
        onClose={() => setViewingStudentDetails(null)}
      />
    </div>
  );
};

export default CompanyDashboard;