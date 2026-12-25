import { useCallback, useEffect, useState } from 'react';
import CompanyDetailsModal from '../components/dashboard/CompanyDetailsModal';
import OverviewTab from '../components/dashboard/OverviewTab';
import ReportsTab from '../components/dashboard/ReportsTab';
import VerificationTab from '../components/dashboard/VerificationTab';

const AdminDashboard = () => {
  // Stores current selected tab.
  const [activeTab, setActiveTab] = useState('verification');
  const [pendingCompanies, setPendingCompanies] = useState([]);  // Stores all companies waiting for approval.
  const [loading, setLoading] = useState(true);      // Shows loading spinner.
  const [message, setMessage] = useState('');
  
  const [viewingCompanyDetails, setViewingCompanyDetails] = useState(null);
  const [metrics, setMetrics] = useState(null);    // Stores dashboard statistics.
  const [branchAnalytics, setBranchAnalytics] = useState([]);    // Stores department-wise statistics.

  const [reportType, setReportType] = useState('student-placement');    // Stores selected report (company-wise or student-wise or branch-wise).
  const [reportData, setReportData] = useState([]);          // Stores generated report.

  const fetchPendingCompanies = useCallback(async () => {
      // Retrieve the JWT token from local storage for authentication
      const token = localStorage.getItem('token');    
      if (!token) {
        throw new Error("No login token found. Please log in again.");
      }

      const response = await fetch('http://localhost:5000/api/admin/pending-companies', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Include the JWT token in the Authorization header (JWT token is sent.)
          'Authorization': `Bearer ${token}` 
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load companies.');
      }
      return data;
  }, []);

  useEffect(() => {
    let active = true;
    fetchPendingCompanies()
      .then((companies) => {
        if (active) setPendingCompanies(companies);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        if (active) setMessage(error.message || 'Server error connecting to backend.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPendingCompanies]);

  const loadPendingCompanies = async () => {
    setLoading(true);
    try {
      setPendingCompanies(await fetchPendingCompanies());
    } catch (error) {
      console.error('Error fetching data:', error);
      setMessage(error.message || 'Server error connecting to backend.');
    } finally {
      setLoading(false);
    }
  };

  const fetchGlobalMetrics = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/admin/dashboard-stats', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (response.ok) {
        setMetrics(data.metrics);
        setBranchAnalytics(data.branchAnalytics);
      } else {
        setMessage(data.message || 'Could not compile campus statistics.');
      }
    } catch (error) {
      console.error('Metrics loading error:', error);
      setMessage('Error loading metric endpoints.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomReport = async (type) => {
    setLoading(true);
    setReportData([]);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/admin/reports/${type}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (response.ok) {
        setReportData(data);
      } else {
        setMessage(data.message || 'Failed generating selected report dataset.');
      }
    } catch (error) {
      console.error('Report aggregation error:', error);
      setMessage('Error parsing report arrays.');
    } finally {
      setLoading(false);
    }
  };

  // EVENT HANDLERS

  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    setMessage('');
    if (tabName === 'verification') loadPendingCompanies();
    if (tabName === 'overview') fetchGlobalMetrics();
    if (tabName === 'reports') fetchCustomReport(reportType);
  };

  const handleReportTypeChange = (newType) => {
    setReportType(newType);
    fetchCustomReport(newType);
  };

  const handleApprove = async (companyId) => {
    try {
      const token = localStorage.getItem('token'); 
      const response = await fetch(`http://localhost:5000/api/admin/approve-company/${companyId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        }
      });

      const data = await response.json();
      if (response.ok) {
        // Remove the approved company from the pending list
        setPendingCompanies(pendingCompanies.filter(company => company.id !== companyId));
        alert('Company verified successfully!');
      } else {
        alert(data.message || 'Verification failed.');
      }
    } catch (error) {
      console.error('Error verifying company:', error);
      alert('Error updating status.');
    }
  };

  const handleOpenDetails = async (company) => {
    try {
      const currentName = company.name || company.company_name || "Unnamed Company";
      const token = localStorage.getItem('token');

      if (company.description || company.website) {
        setViewingCompanyDetails({
          ...company,
          company_name: currentName
        });
        return;
      }

      const response = await fetch(`http://localhost:5000/api/admin/company-profile/${company.id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const backendData = data.profile || data;
        
        setViewingCompanyDetails({
          ...company,
          ...backendData,
          company_name: currentName || backendData.company_name || backendData.name
        });
      } else {
        setViewingCompanyDetails({
          ...company,
          company_name: currentName
        });
      }
    } catch (error) {
      console.error('Profile metadata lookup failed:', error);
      setViewingCompanyDetails({
        ...company,
        company_name: company.name || company.company_name || "Unnamed Company"
      });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token'); 
    window.location.href = '/login';   
  };

  return (
    <div className="min-h-screen bg-white px-4 py-5 font-sans sm:px-6 sm:py-8 lg:px-8">
      
      {/* Header Context Section */}
      <header className="mx-auto mb-6 flex w-full max-w-screen-2xl flex-col items-start justify-between gap-4 rounded-3xl border border-white/80 bg-white/80 p-5 shadow-panel backdrop-blur-xl sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-linear-to-br from-deep-space-blue-600 to-dark-teal-600 text-white shadow-lg shadow-deep-space-blue-600/20">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-deep-space-blue-700">
                PlacementHub
              </p>
              <h2 className="text-xl font-black tracking-tight text-thistle-950 sm:text-2xl">Admin Control Center</h2>
            </div>
          </div>
          <p className="text-sm font-medium text-lilac-ash-600">
            Manage and verify platform registration requests
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="group inline-flex items-center gap-2 rounded-xl border border-thistle-200 bg-thistle-50 px-4 py-2.5 text-xs font-bold text-thistle-800 shadow-sm transition-all hover:bg-thistle-100"
        >
          <svg className="h-4 w-4 text-thistle-700 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Log Out
        </button>
      </header>

      {/* VIEW CONTROLLER TAB SEGMENTATION BAR */}
      <div className="mx-auto mb-6 w-full max-w-screen-2xl">
        <nav aria-label="Admin dashboard" className="flex gap-1 overflow-x-auto rounded-2xl border border-white/80 bg-white/75 p-2 shadow-panel backdrop-blur sm:gap-2">
          <button
            type="button"
            aria-pressed={activeTab === 'verification'}
            onClick={() => handleTabChange('verification')}
            className={`rounded-xl px-4 py-3 font-bold text-xs sm:text-sm whitespace-nowrap transition-all ${
              activeTab === 'verification' 
                ? 'bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20'
                : 'text-thistle-600 hover:bg-dark-teal-50 hover:text-deep-space-blue-800'
            }`}
          >
            🏢 Pending Verifications ({pendingCompanies.length})
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'overview'}
            onClick={() => handleTabChange('overview')}
            className={`rounded-xl px-4 py-3 font-bold text-xs sm:text-sm whitespace-nowrap transition-all ${
              activeTab === 'overview' 
                ? 'bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20'
                : 'text-thistle-600 hover:bg-dark-teal-50 hover:text-deep-space-blue-800'
            }`}
          >
            📈 Platform Metrics Overview
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'reports'}
            onClick={() => handleTabChange('reports')}
            className={`rounded-xl px-4 py-3 font-bold text-xs sm:text-sm whitespace-nowrap transition-all ${
              activeTab === 'reports' 
                ? 'bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 text-white shadow-md shadow-deep-space-blue-600/20'
                : 'text-thistle-600 hover:bg-dark-teal-50 hover:text-deep-space-blue-800'
            }`}
          >
            📊 Placement Reports
          </button>
        </nav>
      </div>

      {/* MAIN LAYOUT WRAPPER */}
      <main className="mx-auto w-full max-w-screen-2xl space-y-6">
        {message && (
          <div role="status" className="flex items-center gap-2 rounded-2xl border border-thistle-200 bg-thistle-50 p-4 text-sm font-medium text-thistle-900 shadow-sm">
            <span>⚠️</span> {message}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-deep-space-blue-200 border-t-deep-space-blue-700"></div>
            <p className="text-sm font-medium text-lilac-ash-600 animate-pulse">
              Syncing secure endpoints data records...
            </p>
          </div>
        ) : (
          <>
            {activeTab === 'verification' && (
              <VerificationTab 
                pendingCompanies={pendingCompanies}
                onOpenDetails={handleOpenDetails}
                onApprove={handleApprove}
              />
            )}

            {activeTab === 'overview' && (
              <OverviewTab 
                metrics={metrics}
                branchAnalytics={branchAnalytics}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsTab 
                reportType={reportType}
                reportData={reportData}
                onReportTypeChange={handleReportTypeChange}
              />
            )}
          </>
        )}
      </main>

      <CompanyDetailsModal
        company={viewingCompanyDetails}
        onClose={() => setViewingCompanyDetails(null)}
      />
    </div>
  );
};

export default AdminDashboard;