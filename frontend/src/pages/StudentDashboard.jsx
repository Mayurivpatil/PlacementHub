import { useCallback, useEffect, useState } from "react";
import API from "../api"; // Axios instance
import AcademicProfileTab from "../components/dashboard/AcademicProfileTab";
import ExploreJobsTab from "../components/dashboard/ExploreJobsTab";
import InterviewSlotsTab from "../components/dashboard/InterviewSlotsTab";
import UploadResumeTab from "../components/dashboard/UploadResumeTab";

const StudentDashboard = () => {
  const [activeTab, setActiveTab] = useState("profile");
  const [studentName] = useState(() => localStorage.getItem("name") || "");
  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [metrics, setMetrics] = useState({
    appliedCompanies: 0,
    upcomingInterviews: 0,
  });
  const [availableDrives, setAvailableDrives] = useState([]);
  const [myApplications, setMyApplications] = useState({});
  const [interviewSlots, setInterviewSlots] = useState([]);

  // Editing profile
  const [academicForm, setAcademicForm] = useState({
    branch: "",
    cgpa: "",
    graduation_year: "",
    phone: "",
    address: "",
  });
  const [newSkill, setNewSkill] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [message, setMessage] = useState({ text: "", isError: false });
  const [loading, setLoading] = useState(false);  // Used while applying.

  const fetchProfileData = useCallback(async () => {
    const res = await API.get("/student/profile");
    return res.data;
  }, []);

  const applyProfileData = useCallback((data) => {
    setProfile(data.profile);
    setSkills(data.skills);
    if (data.profile) {
      setAcademicForm({
        branch: data.profile.branch || "",
        cgpa: data.profile.cgpa || "",
        graduation_year: data.profile.graduation_year || "",
        phone: data.profile.phone || "",
        address: data.profile.address || "",
      });
    }
  }, []);

  const fetchDashboardMetrics = useCallback(async () => {
    const [metricsRes, slotsRes] = await Promise.all([
      API.get("/student/metrics"),
      API.get("/interviews/my-schedule"),
    ]);
    return {
      appliedCompanies: metricsRes.data.appliedCompanies,
      upcomingInterviews: slotsRes.data.length,
      interviewSlots: slotsRes.data,
    };
  }, []);

  const applyDashboardMetrics = useCallback((data) => {
    setInterviewSlots(data.interviewSlots);
    setMetrics({
      appliedCompanies: data.appliedCompanies,
      upcomingInterviews: data.upcomingInterviews,
    });
  }, []);

  const fetchJobFeeds = useCallback(async () => {
    const [drivesRes, appsRes] = await Promise.all([
      API.get("/drives"),
      API.get("/applications/my-applications"),
    ]);
    const appsMap = {};
    appsRes.data.forEach((app) => {
      if (app.drive_id) appsMap[app.drive_id] = app;
    });
    return {
      drives: drivesRes.data,
      applications: appsMap,
      appliedCount: appsRes.data.length,
    };
  }, []);

  const applyJobFeeds = useCallback((data) => {
    setAvailableDrives(data.drives);
    setMyApplications(data.applications);
    setMetrics((prev) => ({
      ...prev,
      appliedCompanies: data.appliedCount,
    }));
  }, []);

  useEffect(() => {
    let active = true;
    fetchProfileData()
      .then((data) => {
        if (active) applyProfileData(data);
      })
      .catch((err) => console.error("Error fetching profile details", err));
    fetchDashboardMetrics()
      .then((data) => {
        if (active) applyDashboardMetrics(data);
      })
      .catch((err) => console.error("Error gathering dynamic metrics", err));
    fetchJobFeeds()
      .then((data) => {
        if (active) applyJobFeeds(data);
      })
      .catch((err) => console.error("Error setting up job feeds", err));
    return () => {
      active = false;
    };
  }, [
    fetchProfileData,
    applyProfileData,
    fetchDashboardMetrics,
    applyDashboardMetrics,
    fetchJobFeeds,
    applyJobFeeds,
  ]);

  const fetchMyInterviewSchedule = async () => {
    try {
      const res = await API.get("/interviews/my-schedule");
      setInterviewSlots(res.data);

      setMetrics((prev) => ({ ...prev, upcomingInterviews: res.data.length }));
    } catch (err) {
      console.error("Error fetching student interview lineup:", err);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setMessage({ text: "", isError: false });
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setMessage({ text: "", isError: false });
    try {
      await API.put("/student/profile", academicForm);
    } catch {
      setMessage({
        text: "Failed to update academic milestones.",
        isError: true,
      });
      return;
    }

    setMessage({ text: "Academic records saved successfully!", isError: false });
    setTimeout(() => {
      setMessage((prev) =>
        prev.text === "Academic records saved successfully!"
          ? { text: "", isError: false }
          : prev,
      );
    }, 4000);

    Promise.all([fetchProfileData(), fetchJobFeeds()])
      .then(([profileData, jobFeedData]) => {
        applyProfileData(profileData);
        applyJobFeeds(jobFeedData);
      })
      .catch((err) => console.error("Profile refresh error", err));
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    try {
      await API.post("/student/skills", { skill_name: newSkill });
      setNewSkill("");
      applyProfileData(await fetchProfileData());
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveSkill = async (skillName) => {
    try {
      await API.delete("/student/skills", { 
        data: { skill_name: skillName } 
      });
      
      setSkills((prevSkills) => prevSkills.filter((skill) => skill.skill_name !== skillName));
      setMessage({ text: "Skill removed successfully!", isError: false });

      setTimeout(() => {
        setMessage((prev) => 
          prev.text === "Skill removed successfully!" ? { text: "", isError: false } : prev
        );
      }, 3000);
    } catch (err) {
      console.error("Error deleting target skill record:", err);
      setMessage({ text: "Failed to delete skill from profile.", isError: true });
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      setMessage({
        text: "Invalid file format selected. Please upload a PDF file.",
        isError: true,
      });
      setResumeFile(null);
      e.target.value = "";
      return;
    }

    setMessage({ text: "", isError: false });
    setResumeFile(selectedFile);
  };

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!resumeFile) return;

    const formData = new FormData();
    formData.append("resume", resumeFile);

    setMessage({ text: "Uploading resume ...", isError: false });
    try {
      await API.post("/student/upload-resume", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    } catch (err) {
      setMessage({
        text: err.response?.data?.message || "Upload rejected.",
        isError: true,
      });
      return;
    }

    setMessage({ text: "Resume Uploaded successfully!", isError: false });
    setResumeFile(null);
    fetchProfileData()
      .then(applyProfileData)
      .catch((err) => console.error("Profile refresh error", err));
  };

  const handleApply = async (driveId) => {
    if (!driveId) return;
    setLoading(true);
    setMessage({ text: "", isError: false });

    try {
      await API.post(`/applications/apply/${driveId}`);
    } catch (error) {
      setMessage({
        text: error.response?.data?.message || "Application submission failed.",
        isError: true,
      });
      setLoading(false);
      return;
    }

    setMessage({ text: "Application submitted cleanly!", isError: false });
    setTimeout(() => {
      setMessage((prev) =>
        prev.text === "Application submitted cleanly!"
          ? { text: "", isError: false }
          : prev,
      );
    }, 4000);
    setMyApplications((prev) => ({
      ...prev,
      [driveId]: { status: "Applied" },
    }));
    try {
      const [dashboardData, jobFeedData] = await Promise.all([
        fetchDashboardMetrics(),
        fetchJobFeeds(),
      ]);
      applyDashboardMetrics(dashboardData);
      applyJobFeeds(jobFeedData);
    } catch (error) {
      console.error("Dashboard refresh after application failed", error);
    } finally {
      setLoading(false);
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
                Student workspace
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 sm:flex">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-deep-space-blue-100 text-sm font-black text-deep-space-blue-800">
                {studentName.trim().charAt(0).toUpperCase() || "S"}
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-lilac-ash-500">
                  Signed in as
                </p>
                <span className="text-sm font-semibold text-thistle-800">
                  {studentName || "Student"}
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
          <nav aria-label="Student dashboard" className="flex gap-1.5 overflow-x-auto md:flex-col">
          <button
            type="button"
            aria-pressed={activeTab === "profile"}
            onClick={() => handleTabChange("profile")}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition md:w-full ${activeTab === "profile" ? "bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20" : "text-thistle-700 hover:bg-dark-teal-50 hover:text-deep-space-blue-800"}`}
          >
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-lg text-base ${activeTab === "profile" ? "bg-white/15" : "bg-white"}`}>👤</span>
            <span className="whitespace-nowrap">Academic Profile</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "jobs"}
            onClick={() => handleTabChange("jobs")}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition md:w-full ${activeTab === "jobs" ? "bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20" : "text-thistle-700 hover:bg-dark-teal-50 hover:text-deep-space-blue-800"}`}
          >
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-lg text-base ${activeTab === "jobs" ? "bg-white/15" : "bg-white"}`}>⌕</span>
            <span className="whitespace-nowrap">Explore Jobs</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "interviews-timeline"}
            onClick={() => {
              handleTabChange("interviews-timeline");
              fetchMyInterviewSchedule();
            }}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition md:w-full ${activeTab === "interviews-timeline" ? "bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20" : "text-thistle-700 hover:bg-dark-teal-50 hover:text-deep-space-blue-800"}`}
          >
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-lg text-base ${activeTab === "interviews-timeline" ? "bg-white/15" : "bg-white"}`}>◷</span>
            <span className="whitespace-nowrap">Interview Slots</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "resume"}
            onClick={() => handleTabChange("resume")}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition md:w-full ${activeTab === "resume" ? "bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20" : "text-thistle-700 hover:bg-dark-teal-50 hover:text-deep-space-blue-800"}`}
          >
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-lg text-base ${activeTab === "resume" ? "bg-white/15" : "bg-white"}`}>↥</span>
            <span className="whitespace-nowrap">Upload Resume</span>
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
                  Student dashboard
                </p>
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                  Welcome back, {studentName.trim().split(/\s+/)[0] || "Student"}!
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                  Keep your profile up to date, explore new opportunities, and stay ready for your next interview.
                </p>
              </div>
              <div className="hidden min-w-44 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur sm:block">
                <p className="text-xs font-semibold text-white/70">Your next step</p>
                <p className="mt-1 text-sm font-bold">Explore opportunities</p>
              </div>
            </div>
          </section>

          {/* Analytics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              aria-label={`View jobs: ${metrics.appliedCompanies} applied drives`}
              onClick={() => handleTabChange("jobs")}
              className="group flex w-full items-center justify-between rounded-2xl border border-white/80 bg-white/85 p-5 text-left shadow-panel transition duration-200 hover:-translate-y-0.5 hover:border-deep-space-blue-200 sm:p-6"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-lilac-ash-500">
                  Applied Drives
                </p>
                <h3 className="mt-1 text-3xl font-black text-thistle-950">
                  {metrics.appliedCompanies}
                </h3>
              </div>
              <div className="rounded-2xl bg-white p-3 text-xl font-bold text-deep-space-blue-700 transition group-hover:bg-deep-space-blue-100">
                💼
              </div>
            </button>
            <button
              type="button"
              aria-label={`View interviews: ${metrics.upcomingInterviews} scheduled slots`}
              onClick={() => {
                handleTabChange("interviews-timeline");
                fetchMyInterviewSchedule();
              }}
              className="group flex w-full items-center justify-between rounded-2xl border border-white/80 bg-white/85 p-5 text-left shadow-panel transition duration-200 hover:-translate-y-0.5 hover:border-dark-teal-200 sm:p-6"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-lilac-ash-500">
                  Scheduled Slots
                </p>
                <h3 className="mt-1 text-3xl font-black text-thistle-950">
                  {metrics.upcomingInterviews}
                </h3>
              </div>
              <div className="rounded-2xl bg-dark-teal-50 p-3 text-xl font-bold text-dark-teal-700 transition group-hover:bg-dark-teal-100">
                📅
              </div>
            </button>
          </div>

          {/* Toast Notification Feed */}
          {message.text && (
            <div
              className={`p-4 rounded-lg text-sm font-medium border transition-all ${message.isError ? "bg-red-50 border-red-200 text-red-700" : "bg-emerald-50 border-emerald-200 text-emerald-700"}`}
            >
              {message.text}
            </div>
          )}

          {/* Dynamic Render Tabs */}
          {activeTab === "profile" && (
            <AcademicProfileTab
              skills={skills}
              academicForm={academicForm}
              setAcademicForm={setAcademicForm}
              handleProfileUpdate={handleProfileUpdate}
              handleAddSkill={handleAddSkill}
              handleRemoveSkill={handleRemoveSkill}
              newSkill={newSkill}
              setNewSkill={setNewSkill}
            />
          )}

          {activeTab === "jobs" && (
            <ExploreJobsTab
              availableDrives={availableDrives}
              myApplications={myApplications}
              profile={profile}
              loading={loading}
              handleApply={handleApply}
            />
          )}

          {activeTab === "interviews-timeline" && (
            <InterviewSlotsTab interviewSlots={interviewSlots} />
          )}

          {activeTab === "resume" && (
            <UploadResumeTab
              profile={profile}
              resumeFile={resumeFile}
              handleResumeUpload={handleResumeUpload}
              handleFileChange={handleFileChange}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default StudentDashboard;