import React from "react";
import { formatDate } from "../../utils/date";

const ActiveDrivesTab = ({
  myDrives,
  expandedDriveId,   // Which drive is currently expanded
  onFetchApplicants,  // Function that fetches applicants from backend.
  selectedDriveApplicants,  // Array containing all applicants of the selected drive.
  onStatusUpdate,
  onOpenScheduleModal,
  onOpenDetailsModal,
}) => {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">Your Active Hiring</h2>
      {myDrives.length === 0 ? (
        <div className="bg-white p-8 text-center rounded-xl border border-gray-100 text-gray-400 shadow-panel">
          No live placement windows open yet. Click "Post New Job Drive" to
          configure one.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {myDrives.map((drive) => (
            <div
              key={drive.id}
              className="bg-white rounded-xl shadow-panel border border-gray-100 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onFetchApplicants(drive.id)}
                aria-expanded={expandedDriveId === drive.id}
                className="grid w-full gap-5 p-5 text-left transition hover:bg-deep-space-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-deep-space-blue-400 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-dark-teal-700">
                      Placement opportunity
                    </span>
                    <h3 className="mt-1 text-xl font-bold text-deep-space-blue-900 sm:text-2xl">
                      {drive.job_role}
                    </h3>
                    <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-dark-teal-100 bg-dark-teal-50 px-3 py-1.5 text-sm font-medium text-dark-teal-800">
                      <span aria-hidden="true">📍</span>
                      {drive.location || "Remote"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span className="rounded-2xl bg-linear-to-r from-deep-space-blue-700 to-dark-teal-600 px-4 py-2 text-white shadow-panel">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/75">
                        Annual package
                      </span>
                      <span className="text-base font-bold">{drive.package} LPA</span>
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-xl border border-deep-space-blue-100 bg-deep-space-blue-50 px-3 py-2 text-xs font-bold text-deep-space-blue-800">
                      {expandedDriveId === drive.id
                        ? "Hide candidates"
                        : "Review candidates"}
                      <span aria-hidden="true">
                        {expandedDriveId === drive.id ? "↑" : "↓"}
                      </span>
                    </span>
                  </div>
                </div>

                {(drive.description || drive.job_description) && (
                  <div className="rounded-2xl border border-dark-teal-100 bg-dark-teal-50/60 px-4 py-3">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-dark-teal-700">
                      Skills & role focus
                    </span>
                    <p className="mt-1 whitespace-pre-line text-sm font-medium leading-relaxed text-deep-space-blue-900">
                      {drive.description || drive.job_description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
                  <div className="rounded-xl border border-deep-space-blue-100 bg-deep-space-blue-50/60 p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-deep-space-blue-600">
                      Minimum CGPA
                    </span>
                    <span className="mt-1 block text-sm font-bold text-deep-space-blue-900">
                      ≥ {drive.eligibility_cgpa || drive.eligibility_criteria || "0"}
                    </span>
                  </div>
                  <div className="rounded-xl border border-thistle-200 bg-thistle-50/60 p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-thistle-700">
                      Application deadline
                    </span>
                    <span className="mt-1 block text-sm font-bold text-thistle-900">
                      {formatDate(drive.last_date)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-dark-teal-100 bg-dark-teal-50/60 p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-dark-teal-700">
                      Placement date
                    </span>
                    <span className="mt-1 block text-sm font-bold text-dark-teal-900">
                      {formatDate(drive.drive_date)}
                    </span>
                  </div>
                </div>
              </button>

              {expandedDriveId === drive.id && (
                <div className="border-t border-gray-100 bg-gray-50/50 p-6 space-y-3">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Applied Candidates
                  </h4>
                  {selectedDriveApplicants.length === 0 ? (
                    <p className="text-sm text-gray-400 italic py-1">
                      No Applied Candidates
                    </p>
                  ) : (
                    <div className="overflow-x-auto border rounded-xl bg-white shadow-panel">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-gray-50 text-gray-600 font-semibold border-b text-xs">
                            <th className="px-4 py-3">Student Name</th>
                            <th className="px-4 py-3">Branch</th>
                            <th className="px-4 py-3">CGPA</th>
                            <th className="px-4 py-3 text-center">Profile</th>
                            <th className="px-4 py-3">Current Stage</th>
                            <th className="px-4 py-3 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-gray-700">
                          {selectedDriveApplicants.map((app) => {
                            const targetApplicationId =
                              app.id || app.application_id;
                            const isScheduled =
                              app.status === "Interview Scheduled" ||
                              app.application_status === "Interview Scheduled";

                            const rawDate =
                              app.interview_date ||
                              app.date ||
                              app.scheduled_date ||
                              app.interview?.date;
                            const time =
                              app.interview_time ||
                              app.time ||
                              app.scheduled_time ||
                              app.interview?.time;
                            const mode =
                              app.interview_mode ||
                              app.mode ||
                              app.interview?.mode ||
                              "Online";
                            const link =
                              app.meeting_link ||
                              app.interview_link ||
                              app.link ||
                              app.interview?.link ||
                              app.interview?.meeting_link;
                            const venue =
                              app.interview_venue ||
                              app.venue ||
                              app.interview?.venue;

                            return (
                              <React.Fragment
                                key={app.id || targetApplicationId}
                              >
                                {/* Standard Candidate Data Row */}
                                <tr className="hover:bg-gray-50/30 transition-colors">
                                  <td className="px-4 py-3 font-semibold text-gray-900">
                                    {app.student_name}
                                  </td>
                                  <td className="px-4 py-3 text-xs">
                                    {app.branch || "N/A"}
                                  </td>
                                  <td className="px-4 py-3 font-medium">
                                    {app.cgpa || "N/A"}
                                  </td>

                                  <td className="px-4 py-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onOpenDetailsModal
                                          ? onOpenDetailsModal(app)
                                          : console.log(
                                              "Details application context:",
                                              app,
                                            )
                                      }
                                      className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                                    >
                                      🔍 View Details
                                    </button>
                                  </td>

                                  <td className="px-4 py-3">
                                    <span
                                      className={`inline-block whitespace-nowrap text-center text-xs px-2.5 py-1 font-bold rounded-full border ${
                                        app.status === "Applied"
                                          ? "bg-blue-50 text-blue-700 border-blue-100"
                                          : app.status === "Shortlisted"
                                            ? "bg-amber-50 text-amber-700 border-amber-100"
                                            : app.status === "Interview Scheduled"
                                              ? "bg-indigo-50 text-indigo-700 border-indigo-100 animate-pulse"
                                              : app.status === "Selected" || app.status === "Placed"
                                                ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                                : "bg-rose-50 text-rose-700 border-rose-100"
                                      }`}
                                    >
                                      {app.status === "Selected" ? "Placed" : app.status}
                                    </span>
                                  </td>

                                  <td className="px-4 py-3 text-center">
                                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                      {app.status === "Applied" && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onStatusUpdate(
                                              targetApplicationId,
                                              "Shortlisted",
                                            )
                                          }
                                          className="bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition"
                                        >
                                          Shortlist
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => onOpenScheduleModal(app)}
                                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition"
                                      >
                                        Schedule 🗓️
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          onStatusUpdate(
                                            targetApplicationId,
                                            "Selected",
                                          )
                                        }
                                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition"
                                      >
                                        Place
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          onStatusUpdate(
                                            targetApplicationId,
                                            "Rejected",
                                          )
                                        }
                                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition"
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  </td>
                                </tr>

                                {/* Scheduled Interview Details Row */}
                                {isScheduled && (
                                  <tr className="bg-indigo-50/40">
                                    <td
                                      colSpan="6"
                                      className="px-6 py-3 border-l-4 border-indigo-500 text-xs"
                                    >
                                      <div className="flex flex-wrap items-center gap-6 text-gray-600 font-medium">
                                        <span className="text-indigo-900 font-bold flex items-center gap-1">
                                          ⏱️ Scheduled Interview Details:
                                        </span>
                                        <span>
                                          <strong className="text-gray-800">
                                            Date:
                                          </strong>{" "}
                                          {rawDate && rawDate !== "Pending"
                                            ? formatDate(rawDate)
                                            : "Pending"}
                                        </span>
                                        <span>
                                          <strong className="text-gray-800">
                                            Time:
                                          </strong>{" "}
                                          {time || "Pending"}
                                        </span>
                                        <span>
                                          <strong className="text-gray-800">
                                            Type:
                                          </strong>{" "}
                                          {mode}
                                        </span>
                                        {link ? (
                                          <a
                                            href={
                                              link.startsWith("http")
                                                ? link
                                                : `https://${link}`
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 rounded-xl shadow-sm transition-all duration-200 group active:scale-95"
                                          >
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse group-hover:bg-white"></span>
                                            Join Meeting
                                          </a>
                                        ) : venue ? (
                                          <span>
                                            <strong className="text-gray-800">
                                              Location:
                                            </strong>{" "}
                                            {venue}
                                          </span>
                                        ) : (
                                          <span className="text-gray-400 italic">
                                            No link or address provided
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ActiveDrivesTab;