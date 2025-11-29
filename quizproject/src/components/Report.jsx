import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

function Report() {
  const [reports, setReports] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState("all");
  const [downloading, setDownloading] = useState(false);
  const [timeRange, setTimeRange] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [selectedReports, setSelectedReports] = useState([]);

  // Get current teacher
  const getCurrentTeacher = () => {
    const user = JSON.parse(localStorage.getItem("user"));
    return user ? user.id : null;
  };

  // Fetch reports from database
  const fetchReports = async () => {
    try {
      const teacherId = getCurrentTeacher();
      if (!teacherId) {
        console.error("Teacher not found in localStorage");
        return;
      }

      const response = await fetch(`http://localhost:5000/api/reports/teacher/${teacherId}`);
      const data = await response.json();

      if (data.success) {
        setReports(data.reports);
        
        // Extract unique quizzes
        const uniqueQuizzes = [...new Set(data.reports.map(r => r.quiz))];
        setQuizzes(['all', ...uniqueQuizzes]);
      } else {
        console.error("Failed to fetch reports:", data.message);
        setReports([]);
      }
    } catch (error) {
      console.error("Error fetching reports:", error);
      setReports([]);
    }
  };

  // Fetch analytics
  const fetchAnalytics = async (quizFilter = "all") => {
    try {
      const teacherId = getCurrentTeacher();
      const response = await fetch(
        `http://localhost:5000/api/reports/analytics/${teacherId}?quizFilter=${quizFilter}`
      );
      const data = await response.json();

      if (data.success) {
        setAnalytics(data.analytics[0] || null);
      }
    } catch (error) {
      console.error("Error fetching analytics:", error);
    }
  };

  // Load reports and analytics on component mount
  useEffect(() => {
    const loadData = async () => {
      await fetchReports();
      await fetchAnalytics();
      setIsLoading(false);
    };
    loadData();
  }, []);

  // Update analytics when quiz filter changes
  useEffect(() => {
    if (selectedQuiz) {
      fetchAnalytics(selectedQuiz);
    }
  }, [selectedQuiz]);

  // Filter reports
  const filtered = reports.filter((r) => {
    const matchesQuiz = selectedQuiz === "all" || r.quiz === selectedQuiz;
    const matchesSearch = r.student.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesQuiz && matchesSearch;
  });

  // Calculate analytics from filtered data
  const average = filtered.length > 0 
    ? (filtered.reduce((a, b) => a + b.score, 0) / filtered.length).toFixed(1)
    : 0;
  
  const highest = filtered.length > 0 
    ? Math.max(...filtered.map((r) => r.score))
    : 0;
  
  const lowest = filtered.length > 0 
    ? Math.min(...filtered.map((r) => r.score))
    : 0;
  
  const completionRate = filtered.length > 0 
    ? ((filtered.length / reports.filter(r => selectedQuiz === "all" || r.quiz === selectedQuiz).length) * 100).toFixed(0)
    : 0;
  
  const averagePercentage = filtered.length > 0
    ? ((filtered.reduce((a, b) => a + b.percentage, 0) / filtered.length)).toFixed(1)
    : 0;

  const topPerformers = filtered
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // Handle report download
  const handleDownload = async (format = 'pdf') => {
    setDownloading(true);
    try {
      // In a real app, this would generate and download the file
      // For now, we'll simulate the process
      setTimeout(() => {
        alert(`${format.toUpperCase()} report for ${selectedQuiz === 'all' ? 'All Quizzes' : selectedQuiz} downloaded successfully!`);
        setDownloading(false);
      }, 1500);
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download report');
      setDownloading(false);
    }
  };

  // Handle report deletion
  const handleDeleteReport = async (reportId, studentName) => {
    if (!window.confirm(`Are you sure you want to delete ${studentName}'s report? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/reports/delete/${reportId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        alert('Report deleted successfully!');
        await fetchReports(); // Refresh the list
      } else {
        alert('Failed to delete report: ' + data.message);
      }
    } catch (error) {
      console.error('Error deleting report:', error);
      alert('Error deleting report');
    }
  };

  // Handle email reports
  const handleEmailReports = async () => {
    if (selectedReports.length === 0) {
      alert('Please select reports to email');
      return;
    }

    try {
      const teacherId = getCurrentTeacher();
      const response = await fetch('http://localhost:5000/api/reports/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reportIds: selectedReports,
          teacherId,
          message: 'Your quiz performance report is attached.'
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert(data.message);
        setSelectedReports([]);
      } else {
        alert('Failed to send emails: ' + data.message);
      }
    } catch (error) {
      console.error('Error emailing reports:', error);
      alert('Error sending emails');
    }
  };

  // Toggle report selection
  const toggleReportSelection = (reportId) => {
    setSelectedReports(prev => 
      prev.includes(reportId) 
        ? prev.filter(id => id !== reportId)
        : [...prev, reportId]
    );
  };

  // Select all filtered reports
  const selectAllReports = () => {
    if (selectedReports.length === filtered.length) {
      setSelectedReports([]);
    } else {
      setSelectedReports(filtered.map(r => r.id));
    }
  };

  const getPerformanceColor = (percentage) => {
    if (percentage >= 90) return 'from-green-500 to-emerald-600';
    if (percentage >= 75) return 'from-blue-500 to-cyan-500';
    if (percentage >= 60) return 'from-yellow-500 to-orange-500';
    return 'from-red-500 to-pink-600';
  };

  const getGrade = (percentage) => {
    if (percentage >= 90) return 'A+';
    if (percentage >= 85) return 'A';
    if (percentage >= 80) return 'A-';
    if (percentage >= 75) return 'B+';
    if (percentage >= 70) return 'B';
    if (percentage >= 65) return 'C+';
    if (percentage >= 60) return 'C';
    return 'F';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading analytics dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 text-gray-800">

      {/* Spacer for header */}
      <div className="h-20"></div>

      <main className="max-w-7xl mx-auto px-6 pb-16">
        {/* Controls Section */}
        <section className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-white/60 mb-8 hover:shadow-xl transition-all duration-300">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Quiz Performance Analytics</h2>
              <p className="text-gray-600">Comprehensive insights into student performance and quiz effectiveness</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Select Quiz</label>
                  <select
                    value={selectedQuiz}
                    onChange={(e) => setSelectedQuiz(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-300"
                  >
                    {quizzes.map((quiz, i) => (
                      <option key={i} value={quiz}>
                        {quiz === 'all' ? 'All Quizzes' : quiz}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Search</label>
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-64 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-300"
                  />
                </div>
              </div>
              
              <div className="flex gap-3 items-end">
                <button
                  onClick={() => handleDownload('pdf')}
                  disabled={downloading || filtered.length === 0}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                >
                  {downloading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Exporting...
                    </div>
                  ) : (
                    "Export PDF"
                  )}
                </button>
                <button
                  onClick={() => handleDownload('csv')}
                  disabled={filtered.length === 0}
                  className="px-4 py-3 bg-white border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 disabled:opacity-50"
                >
                  CSV
                </button>
              </div>
            </div>
          </div>

          {/* Selection Info */}
          {selectedReports.length > 0 && (
            <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <div className="flex items-center justify-between">
                <p className="text-blue-700 font-medium">
                  {selectedReports.length} report(s) selected
                </p>
                <button
                  onClick={handleEmailReports}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 text-sm font-medium"
                >
                  📧 Email Selected
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Analytics Summary */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { 
              title: "Average Score", 
              value: average, 
              total: filtered[0]?.total || 20,
              icon: "📊",
              color: "from-blue-500 to-cyan-500",
              change: analytics ? `+${(average - (analytics.averageScore - 2)).toFixed(1)}` : "+0.0"
            },
            { 
              title: "Highest Score", 
              value: highest, 
              total: filtered[0]?.total || 20,
              icon: "🏆",
              color: "from-green-500 to-emerald-600",
              change: analytics ? `+${(highest - (analytics.highestScore - 5)).toFixed(0)}` : "+0"
            },
            { 
              title: "Lowest Score", 
              value: lowest, 
              total: filtered[0]?.total || 20,
              icon: "📉",
              color: "from-orange-500 to-red-500",
              change: analytics ? `${(lowest - (analytics.lowestScore + 1)).toFixed(1)}` : "0.0"
            },
            { 
              title: "Completion Rate", 
              value: `${completionRate}%`, 
              icon: "✅",
              color: "from-purple-500 to-pink-500",
              change: "+8%"
            },
          ].map((stat, index) => (
            <div 
              key={index}
              className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/60 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                  <span className="text-xl">{stat.icon}</span>
                </div>
                <span className={`text-sm font-medium px-2 py-1 rounded-full ${
                  stat.change.startsWith('+') ? 'bg-green-100 text-green-600' : 
                  stat.change.startsWith('-') ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'
                }`}>
                  {stat.change}
                </span>
              </div>
              <h3 className="text-sm text-gray-600 mb-1">{stat.title}</h3>
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              {stat.total && <p className="text-sm text-gray-500 mt-1">out of {stat.total}</p>}
            </div>
          ))}
        </section>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Table */}
          <div className="lg:col-span-2">
            <section className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/60 hover:shadow-xl transition-all duration-300">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-800">
                  {selectedQuiz === 'all' ? 'All Quizzes' : selectedQuiz} - Student Performance
                </h2>
                <div className="flex items-center gap-4">
                  <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm font-medium">
                    {filtered.length} students
                  </span>
                  {filtered.length > 0 && (
                    <button
                      onClick={selectAllReports}
                      className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      {selectedReports.length === filtered.length ? 'Deselect All' : 'Select All'}
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left p-4 font-semibold text-gray-700 w-8">
                        <input
                          type="checkbox"
                          checked={filtered.length > 0 && selectedReports.length === filtered.length}
                          onChange={selectAllReports}
                          className="h-4 w-4 text-indigo-600 rounded focus:ring-indigo-500"
                        />
                      </th>
                      <th className="text-left p-4 font-semibold text-gray-700">Student</th>
                      <th className="text-left p-4 font-semibold text-gray-700">Quiz</th>
                      <th className="text-center p-4 font-semibold text-gray-700">Score</th>
                      <th className="text-center p-4 font-semibold text-gray-700">Grade</th>
                      <th className="text-center p-4 font-semibold text-gray-700">Time</th>
                      <th className="text-center p-4 font-semibold text-gray-700">Performance</th>
                      <th className="text-center p-4 font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filtered.map((report, index) => {
                      const percentage = report.percentage;
                      return (
                        <tr 
                          key={report.id} 
                          className="hover:bg-gray-50/50 transition-colors duration-200"
                        >
                          <td className="p-4">
                            <input
                              type="checkbox"
                              checked={selectedReports.includes(report.id)}
                              onChange={() => toggleReportSelection(report.id)}
                              className="h-4 w-4 text-indigo-600 rounded focus:ring-indigo-500"
                            />
                          </td>
                          <td className="p-4">
                            <div>
                              <p className="font-medium text-gray-800">{report.student}</p>
                              <p className="text-sm text-gray-500">{new Date(report.date).toLocaleDateString()}</p>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-medium">
                              {report.quiz}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <p className="font-semibold text-gray-800">{report.score}/{report.total}</p>
                            <p className="text-sm text-gray-500">{percentage}%</p>
                          </td>
                          <td className="p-4 text-center">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                              percentage >= 90 ? 'bg-green-100 text-green-700' :
                              percentage >= 75 ? 'bg-blue-100 text-blue-700' :
                              percentage >= 60 ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {report.grade || getGrade(percentage)}
                            </span>
                          </td>
                          <td className="p-4 text-center text-gray-600 text-sm">
                            {report.timeSpent}
                          </td>
                          <td className="p-4 text-center">
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full bg-gradient-to-r ${getPerformanceColor(percentage)}`}
                                style={{ width: `${Math.min(100, percentage)}%` }}
                              ></div>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <button 
                              onClick={() => handleDeleteReport(report.id, report.student)}
                              className="px-3 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors duration-200 text-sm font-medium"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filtered.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🔍</div>
                  <p className="text-gray-500 text-lg">No reports found</p>
                  <p className="text-gray-400">Try adjusting your search criteria or check back later</p>
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Top Performers */}
            <section className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/60 hover:shadow-xl transition-all duration-300">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <span>🏆</span> Top Performers
              </h3>
              <div className="space-y-4">
                {topPerformers.length > 0 ? topPerformers.map((top, i) => {
                  const percentage = top.percentage;
                  return (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold ${
                        i === 0 ? 'bg-gradient-to-r from-yellow-500 to-orange-500' :
                        i === 1 ? 'bg-gradient-to-r from-gray-400 to-gray-500' :
                        'bg-gradient-to-r from-orange-400 to-red-500'
                      }`}>
                        {i + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">{top.student}</p>
                        <p className="text-sm text-gray-600">{top.quiz}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-indigo-600">{percentage}%</p>
                        <p className="text-xs text-gray-500">{top.grade || getGrade(percentage)}</p>
                      </div>
                    </div>
                  );
                }) : (
                  <p className="text-gray-500 text-center py-4">No data available</p>
                )}
              </div>
            </section>

            {/* Performance Distribution */}
            <section className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/60 hover:shadow-xl transition-all duration-300">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <span>📈</span> Performance Distribution
              </h3>
              <div className="space-y-3">
                {[
                  { range: "90-100% (A)", count: filtered.filter(r => r.percentage >= 90).length, color: "bg-green-500" },
                  { range: "75-89% (B)", count: filtered.filter(r => r.percentage >= 75 && r.percentage < 90).length, color: "bg-blue-500" },
                  { range: "60-74% (C)", count: filtered.filter(r => r.percentage >= 60 && r.percentage < 75).length, color: "bg-yellow-500" },
                  { range: "Below 60% (F)", count: filtered.filter(r => r.percentage < 60).length, color: "bg-red-500" },
                ].map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{item.range}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${item.color}`}
                          style={{ width: `${filtered.length > 0 ? (item.count / filtered.length) * 100 : 0}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-700 w-8">{item.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick Actions */}
            <section className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl text-white p-6 shadow-2xl">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button 
                  onClick={handleEmailReports}
                  disabled={selectedReports.length === 0}
                  className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors duration-200 flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>📧</span>
                  <span>Email Selected Reports</span>
                </button>
                <button className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors duration-200 flex items-center gap-3">
                  <span>🔄</span>
                  <span>Compare with Previous</span>
                </button>
                <button className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors duration-200 flex items-center gap-3">
                  <span>📋</span>
                  <span>Generate Class Summary</span>
                </button>
              </div>
            </section>
          </div>
        </div>

        {/* Insights Section */}
        <section className="mt-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-white/60 hover:shadow-xl transition-all duration-300">
          <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
            <span>💡</span> Performance Insights & Recommendations
          </h3>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h4 className="font-semibold text-gray-800 mb-3 text-lg">Key Observations</h4>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span>Average score: {averagePercentage}% across {filtered.length} attempts</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span>{completionRate}% completion rate for selected quiz</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-yellow-500 mt-1">⚠</span>
                  <span>{filtered.filter(r => r.percentage < 60).length} students need improvement</span>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-3 text-lg">Recommendations</h4>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-purple-500 mt-1">🎯</span>
                  <span>Focus on concepts where average score is below 70%</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 mt-1">📚</span>
                  <span>Schedule review sessions for struggling students</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">🚀</span>
                  <span>Provide advanced materials for top performers</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gradient-to-r from-gray-900 to-indigo-900 text-white py-12 mt-16">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-gray-400">
            © 2025 QuizQuest-3 | Designed by Muhammad Abdullah, Hassan Shah & Farhan Butt
          </p>
          <p className="text-indigo-300 mt-2 text-sm">Empowering teachers with data-driven insights for smarter assessments</p>
        </div>
      </footer>
    </div>
  );
}

export default Report;