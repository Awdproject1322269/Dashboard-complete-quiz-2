import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useLocation, useNavigate } from "react-router-dom";

// ✅ AUTO LOGOUT TIMER COMPONENT
function AutoLogoutTimer() {
  const [timeLeft, setTimeLeft] = useState('');
  
  useEffect(() => {
    const calculateTimeLeft = () => {
      const loginTime = localStorage.getItem("loginTime");
      if (!loginTime) return '';
      
      const timeoutDuration = 30 * 60 * 1000; // 30 minutes
      const elapsedTime = Date.now() - parseInt(loginTime);
      const remainingTime = timeoutDuration - elapsedTime;
      
      if (remainingTime <= 0) {
        return 'Session expired';
      }
      
      const minutes = Math.floor(remainingTime / 60000);
      const seconds = Math.floor((remainingTime % 60000) / 1000);
      
      return `Auto logout in: ${minutes}:${seconds.toString().padStart(2, '0')}`;
    };
    
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);
  
  if (!timeLeft) return null;
  
  return (
    <div className="text-sm text-orange-600 font-medium bg-orange-100 px-3 py-1 rounded-full">
      ⏰ {timeLeft}
    </div>
  );
}

function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialRole = location.state?.role || localStorage.getItem("role") || "Teacher";
  const [userRole] = useState(initialRole);
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    stats: [],
    recentActivities: [],
    upcomingTasks: [],
    performanceData: []
  });

  // API Base URL
  const API_BASE = "http://localhost:5000/api";
  const user = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;
  const userId = user ? user.id : null;

  // Prevent manual access to opposite role dashboard
  useEffect(() => {
    if (!location.state?.role) {
      navigate("/registration");
    }
    localStorage.setItem("role", initialRole);
  }, [initialRole, location.state, navigate]);

  // Load dashboard data
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        if (userRole === "Teacher" && userId) {
          await loadTeacherDashboard();
        } else if (userRole === "Student" && userId) {
          await loadStudentDashboard();
        }
      } catch (error) {
        console.error("Error loading dashboard:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, [userRole, userId]);

  // Load teacher dashboard data (unchanged)
  const loadTeacherDashboard = async () => {
    try {
      // ... (existing teacher dashboard code remains same)
      // Fetch multiple data sources in parallel
      const [quizzesRes, studentsRes, reportsRes, coursesRes, connectionsRes] = await Promise.all([
        fetch(`${API_BASE}/quizzes/teacher/${userId}`),
        fetch(`${API_BASE}/students/teacher/${userId}`),
        fetch(`${API_BASE}/reports/teacher/${userId}`),
        fetch(`${API_BASE}/courses/teacher/${userId}`),
        fetch(`${API_BASE}/connections/stats/${userId}`)
      ]);

      const quizzesData = await quizzesRes.json();
      const studentsData = await studentsRes.json();
      const reportsData = await reportsRes.json();
      const coursesData = await coursesRes.json();
      const connectionsData = await connectionsRes.json();

      // Process stats
      const totalQuizzes = quizzesData.success ? quizzesData.quizzes.length : 0;
      const totalStudents = studentsData.success ? studentsData.students.length : 0;
      const totalCourses = coursesData.success ? coursesData.courses.length : 0;
      const linkedStudents = connectionsData.success ? connectionsData.stats.totalLinked : 0;

      // Calculate average score from reports
      let averageScore = 0;
      if (reportsData.success && reportsData.reports.length > 0) {
        const totalPercentage = reportsData.reports.reduce((sum, report) => sum + report.percentage, 0);
        averageScore = Math.round(totalPercentage / reportsData.reports.length);
      }

      const stats = [
        { value: totalQuizzes.toString(), label: "Quizzes Created", change: "+0", trend: "up" },
        { value: `${averageScore}%`, label: "Average Class Score", change: "+0%", trend: "up" },
        { value: totalStudents.toString(), label: "Active Students", change: "+0", trend: "up" },
        { value: totalCourses.toString(), label: "Courses Created", change: "+0", trend: "up" }
      ];

      // Process recent activities
      const recentActivities = [];
      if (quizzesData.success && quizzesData.quizzes.length > 0) {
        const recentQuiz = quizzesData.quizzes[0];
        recentActivities.push({
          title: `Quiz Created: ${recentQuiz.title}`,
          date: new Date(recentQuiz.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          type: "creation",
          score: null
        });
      }

      if (reportsData.success && reportsData.reports.length > 0) {
        const recentReport = reportsData.reports[0];
        recentActivities.push({
          title: `Report Generated for ${recentReport.quiz}`,
          date: new Date(recentReport.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          type: "report",
          score: null
        });
      }

      if (linkedStudents > 0) {
        recentActivities.push({
          title: `${linkedStudents} Students Linked`,
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          type: "management",
          score: null
        });
      }

      // Process upcoming tasks
      const upcomingTasks = [];
      if (coursesData.success && coursesData.courses.length > 0) {
        coursesData.courses.slice(0, 2).forEach(course => {
          upcomingTasks.push({
            course: course.title,
            date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            type: "Scheduled Quiz",
            students: course.students || 0
          });
        });
      }

      // Process performance data
      const performanceData = reportsData.success ? 
        reportsData.reports.slice(0, 7).map(report => report.percentage) : 
        [65, 80, 50, 90, 70, 85, 75];

      setDashboardData({
        stats,
        recentActivities: recentActivities.length > 0 ? recentActivities : getDefaultActivities(),
        upcomingTasks: upcomingTasks.length > 0 ? upcomingTasks : getDefaultUpcoming(),
        performanceData
      });

    } catch (error) {
      console.error("Error loading teacher dashboard:", error);
      setDashboardData({
        stats: getDefaultStats(),
        recentActivities: getDefaultActivities(),
        upcomingTasks: getDefaultUpcoming(),
        performanceData: [65, 80, 50, 90, 70, 85, 75]
      });
    }
  };

  // Load student dashboard data (UPDATED)
  const loadStudentDashboard = async () => {
    try {
      const response = await fetch(`${API_BASE}/student/dashboard/${userId}`);
      const data = await response.json();

      if (data.success) {
        const stats = [
          { value: data.stats.totalQuizzesAttempted.toString(), label: "Quizzes Attempted", change: "+0", trend: "up" },
          { value: `${data.stats.averageScore}%`, label: "Average Score", change: "+0%", trend: "up" },
          { value: data.stats.pendingQuizzes.toString(), label: "Pending Quizzes", change: "+0", trend: "up" },
          { value: data.stats.totalTeachers.toString(), label: "Connected Teachers", change: "+0", trend: "up" }
        ];

        // Process recent activities from reports
        const recentActivities = data.recentActivities.map(report => ({
          title: `Attempted: ${report.quizTitle}`,
          date: new Date(report.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          type: "quiz",
          score: report.percentage
        }));

        // Process upcoming quizzes
        const upcomingTasks = data.upcomingQuizzes.map(quiz => ({
          course: quiz.title,
          date: new Date(quiz.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          type: "Quiz Available",
          duration: `${quiz.duration} min`
        }));

        // Process performance data from reports
        const performanceData = data.recentActivities.slice(0, 7).map(report => report.percentage);

        setDashboardData({
          stats,
          recentActivities: recentActivities.length > 0 ? recentActivities : getDefaultActivities(),
          upcomingTasks: upcomingTasks.length > 0 ? upcomingTasks : getDefaultUpcoming(),
          performanceData: performanceData.length > 0 ? performanceData : [75, 82, 78, 85, 80, 88, 92]
        });
      } else {
        // Fallback to default data
        setDashboardData({
          stats: getDefaultStats(),
          recentActivities: getDefaultActivities(),
          upcomingTasks: getDefaultUpcoming(),
          performanceData: [75, 82, 78, 85, 80, 88, 92]
        });
      }
    } catch (error) {
      console.error("Error loading student dashboard:", error);
      setDashboardData({
        stats: getDefaultStats(),
        recentActivities: getDefaultActivities(),
        upcomingTasks: getDefaultUpcoming(),
        performanceData: [75, 82, 78, 85, 80, 88, 92]
      });
    }
  };

  // Default data fallbacks
  const getDefaultStats = () => userRole === "Teacher" 
    ? [
        { value: "0", label: "Quizzes Created", change: "+0", trend: "up" },
        { value: "0%", label: "Average Class Score", change: "+0%", trend: "up" },
        { value: "0", label: "Active Students", change: "+0", trend: "up" },
        { value: "0", label: "Courses Created", change: "+0", trend: "up" },
      ]
    : [
        { value: "0", label: "Quizzes Attempted", change: "+0", trend: "up" },
        { value: "0%", label: "Average Score", change: "+0%", trend: "up" },
        { value: "0", label: "Pending Quizzes", change: "+0", trend: "up" },
        { value: "0", label: "Connected Teachers", change: "+0", trend: "up" },
      ];

  const getDefaultActivities = () => userRole === "Teacher"
    ? [
        { title: "No activities yet", date: "Get started by creating your first quiz", type: "creation", score: null },
        { title: "Connect with students", date: "Start linking students to your courses", type: "management", score: null },
        { title: "Create your first course", date: "Add courses to organize your content", type: "creation", score: null },
      ]
    : [
        { title: "No quizzes attempted yet", date: "Start by attempting available quizzes", type: "quiz", score: null },
        { title: "Connect with teachers", date: "Request connections to access quizzes", type: "management", score: null },
        { title: "Check available quizzes", date: "Browse quizzes from connected teachers", type: "quiz", score: null },
      ];

  const getDefaultUpcoming = () => userRole === "Teacher"
    ? [
        { course: "No upcoming tasks", date: "Schedule your first quiz", type: "Get Started", students: 0 },
        { course: "Create course content", date: "Add topics and materials", type: "Setup Required", students: 0 },
      ]
    : [
        { course: "No upcoming quizzes", date: "Connect with teachers first", type: "Action Required", duration: "N/A" },
        { course: "Browse available quizzes", date: "Check quizzes section", type: "Get Started", duration: "N/A" },
      ];

  // Student-specific features
  const studentFeatures = [
    {
      icon: "https://cdn-icons-png.flaticon.com/512/3135/3135715.png",
      title: "My Teachers",
      description: "View connected teachers and send new connection requests.",
      link: "/myteachers",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/1087/1087927.png", 
      title: "Available Quizzes",
      description: "Take quizzes assigned by your connected teachers.",
      link: "/availablequizzes",
      gradient: "from-green-500 to-teal-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/1048/1048953.png",
      title: "My Reports", 
      description: "View your quiz performance and progress reports.",
      link: "/myreports",
      gradient: "from-orange-500 to-red-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/992/992700.png",
      title: "Search Teachers",
      description: "Find and connect with new teachers for more quizzes.",
      link: "/searchteachers", 
      gradient: "from-indigo-500 to-blue-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/1828/1828884.png",
      title: "Quiz History",
      description: "Review your past quiz attempts and performances.",
      link: "/quizhistory",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/3524/3524659.png",
      title: "Settings",
      description: "Adjust your quiz preferences and display settings.",
      link: "/studentsettings",
      gradient: "from-gray-500 to-gray-700"
    }
  ];

  // Teacher features (unchanged)
  const teacherFeatures = [
    {
      icon: "https://cdn-icons-png.flaticon.com/512/1087/1087927.png",
      title: "Create Quiz",
      description: "Upload PDF or type questions to generate interactive quizzes.",
      link: "/quizcreation",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/1828/1828884.png", 
      title: "Teacher Control",
      description: "Mark attendance and allow/disallow students for quizzes.",
      link: "/teachercontrol",
      gradient: "from-green-500 to-teal-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/3135/3135715.png",
      title: "Manage Students", 
      description: "Approve student requests and manage linked students.",
      link: "/managestudents",
      gradient: "from-orange-500 to-red-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/1048/1048953.png",
      title: "Course Management",
      description: "Register courses and add topics for quiz creation.",
      link: "/coursemanagement", 
      gradient: "from-indigo-500 to-blue-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/992/992700.png",
      title: "Reports",
      description: "View, analyze, and export quiz reports for your students.",
      link: "/report",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      icon: "https://cdn-icons-png.flaticon.com/512/3524/3524659.png",
      title: "Settings",
      description: "Adjust quiz parameters, shuffle questions, and set marks.",
      link: "/settings",
      gradient: "from-gray-500 to-gray-700"
    }
  ];

  const features = userRole === "Teacher" ? teacherFeatures : studentFeatures;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 text-gray-800">
      {/* Header Section */}
      <section className="pt-8 pb-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row justify-between items-center gap-6 mb-8">
            <div>
              <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
                Welcome back, {user?.name || userRole}! 👋
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl">
                {userRole === "Teacher" 
                  ? "Manage your classes, create engaging quizzes, and track student progress." 
                  : "Continue your learning journey, attempt quizzes, and monitor your performance."}
              </p>
              <AutoLogoutTimer />
            </div>
            
            {/* Role Display with Logout Button */}
            <div className="flex items-center gap-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg px-6 py-3 border border-white/60 text-center font-semibold">
                {userRole === "Teacher" ? "👨‍🏫 Teacher Dashboard" : "👨‍🎓 Student Dashboard"}
              </div>
              
              {/* Logout Button */}
              <button 
                onClick={() => {
                  localStorage.removeItem("role");
                  localStorage.removeItem("user");
                  localStorage.removeItem("loginTime");
                  navigate("/login");
                }}
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl font-medium transition-colors duration-200"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {dashboardData.stats.map((stat, index) => (
              <div 
                key={index}
                className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/60 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
                    <p className="text-sm text-gray-600 mt-1">{stat.label}</p>
                  </div>
                  <span className={`text-sm font-semibold px-2 py-1 rounded-full ${
                    stat.trend === 'up' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                  }`}>
                    {stat.change}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-1000 ${
                      stat.trend === 'up' ? 'bg-green-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min(100, parseInt(stat.value) * (stat.value.includes('%') ? 1 : 4))}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          {/* Features Grid */}
          <div className="grid gap-8 md:grid-cols-3">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="group bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-white/60 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
              >
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-r ${feature.gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <img src={feature.icon} alt={feature.title} className="w-8 h-8 filter brightness-0 invert" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-3">{feature.title}</h3>
                <p className="text-gray-600 mb-6 leading-relaxed">{feature.description}</p>
                <Link
                  to={feature.link}
                  className="inline-flex items-center text-indigo-600 font-semibold hover:text-indigo-700 group-hover:translate-x-1 transition-transform duration-300"
                >
                  Get Started <span className="ml-2">→</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 pb-16">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Recent Activities */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/60 overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                📈 Recent Activities
                <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  {dashboardData.recentActivities.length}
                </span>
              </h3>
            </div>
            <div className="divide-y divide-gray-100">
              {dashboardData.recentActivities.map((activity, index) => (
                <div 
                  key={index}
                  className="p-6 hover:bg-gray-50/50 transition-colors duration-200 group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        activity.type === 'quiz' ? 'bg-blue-100 text-blue-600' :
                        activity.type === 'report' ? 'bg-purple-100 text-purple-600' :
                        activity.type === 'creation' ? 'bg-green-100 text-green-600' :
                        'bg-orange-100 text-orange-600'
                      }`}>
                        {activity.type === 'quiz' ? '📝' :
                         activity.type === 'report' ? '📊' :
                         activity.type === 'creation' ? '🆕' : '👥'}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800 group-hover:text-indigo-600 transition-colors duration-200">
                          {activity.title}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">{activity.date}</p>
                      </div>
                    </div>
                    {activity.score && (
                      <span className="bg-green-100 text-green-600 px-3 py-1 rounded-full text-sm font-semibold">
                        {activity.score}%
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Tasks */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/60 overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                ⏰ {userRole === "Teacher" ? "Upcoming Tasks" : "Available Quizzes"}
                <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  {dashboardData.upcomingTasks.length}
                </span>
              </h3>
            </div>
            <div className="divide-y divide-gray-100">
              {dashboardData.upcomingTasks.map((task, index) => (
                <div 
                  key={index}
                  className="p-6 hover:bg-gray-50/50 transition-colors duration-200 group"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="text-lg font-semibold text-gray-800 group-hover:text-indigo-600 transition-colors duration-200">
                      {task.course}
                    </h4>
                    <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                      {task.date}
                    </span>
                  </div>
                  <p className="text-gray-600 mb-3">{task.type}</p>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>
                      {userRole === "Teacher" 
                        ? `👥 ${task.students} students` 
                        : `⏱ ${task.duration}`}
                    </span>
                    <button className="text-indigo-600 hover:text-indigo-700 font-medium">
                      {userRole === "Teacher" ? "View Details →" : "Start Quiz →"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Progress Chart */}
        <div className="mt-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/60 p-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8">
            <div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">
                {userRole === "Teacher" ? "Performance Overview" : "My Progress"}
              </h3>
              <p className="text-gray-600">
                {userRole === "Teacher" 
                  ? "Class performance across different subjects" 
                  : "Your progress across attempted quizzes"}
              </p>
            </div>
            <div className="flex gap-2 mt-4 lg:mt-0">
              <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors duration-200">
                Weekly
              </button>
              <button className="px-4 py-2 bg-gray-100 text-gray-600 rounded-xl font-medium hover:bg-gray-200 transition-colors duration-200">
                Monthly
              </button>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-8">
            <div className="flex justify-around items-end h-64 mb-8">
              {dashboardData.performanceData.map((height, index) => (
                <div key={index} className="flex flex-col items-center">
                  <div
                    className="w-12 bg-gradient-to-t from-indigo-500 to-purple-500 rounded-t-xl transition-all duration-1000 hover:from-indigo-600 hover:to-purple-600 hover:shadow-lg"
                    style={{ height: `${height}%` }}
                  ></div>
                  <span className="text-sm text-gray-600 mt-2">W{index + 1}</span>
                </div>
              ))}
            </div>
            <div className="text-center">
              <p className="text-gray-500 text-sm">
                *Interactive progress chart showing {userRole === "Teacher" ? "class average scores" : "your quiz performance"} over time
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;