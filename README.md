🤝 Development Team 🧑‍💻 Developers

Name: Farhan Butt, Abdullah Gujjar, Hassan Shah
GitHub: Awdproject1322269
Email: awdproject123@gmail.com

QuizQuest-3 — Quiz #2 Update 🎯

A modern, role-based quiz application built in React.js & Node.js.
Quiz #2 focuses on completing CRUD operations and finishing Teacher & Student Dashboards with full database integration.

✨ Quiz #2 – Update Overview

In this update, all modules have been completed with full functionality:

👨‍🏫 Teacher Dashboard (Fully Completed)

✔️ Quiz Creation (CRUD)

✔️ Manage Students (CRUD)

✔️ Manage Courses (CRUD)

✔️ Reports & Analytics

✔️ Teacher Settings Page

✔️ Detailed Quiz Reports

✔️ Teacher Control Panel

👨‍🎓 Student Dashboard (New & Fully Completed)
Student Dashboard Features:

✔️ My Teachers — View all teachers assigned

✔️ Available Quizzes — See quizzes assigned & ready to attempt

✔️ My Reports — View performance reports

✔️ Search Teachers — Search teachers by name

✔️ Quiz History — See all previously attempted quizzes

✔️ Settings — Update profile & preferences

CRUD for Students:

Update profile

View + delete attempt history

Store reports & quiz scores

📚 Database Integration (MongoDB)

MongoDB + Mongoose used everywhere.
All CRUD operations, login, dash­boards, and reports are connected to database.

✔️ Teacher Dashboard DB Use

Quizzes stored & updated

Students saved & managed

Courses saved, updated, deleted

Reports generated from attempts

Settings saved in user document

✔️ Student Dashboard DB Use

Profile saved & updated

Quiz attempts stored in attempts

Quiz history fetched from DB

Available quizzes loaded from DB

Reports generated from attempts

Teacher list & search connected to DB

✔️ Collections Used

users

quizzes

courses

attempts

reports

🚀 Live Demo (Local Development)

Frontend: http://localhost:5173

Backend API: http://localhost:5000

🛠️ Tech Stack
Frontend

React.js

React Router DOM

Tailwind CSS

Axios

Vite

Backend

Node.js

Express.js

MongoDB

Mongoose

bcryptjs

CORS

📦 Installation & Setup
1️⃣ Frontend Setup
cd reactproject/quizproject
npm install
npm run dev

Runs on: http://localhost:5173

2️⃣ Backend Setup
cd reactproject/backend
npm install
npm run dev

Runs on: http://localhost:5000

3️⃣ Database Setup

Open MongoDB Compass

Connect to: mongodb://localhost:27017

Database quizapp is auto-created

Collections auto-generated:

users

quizzes

courses

attempts

reports

⚙️ Environment Variables

Create backend/.env

PORT=5000
MONGODB_URI=mongodb://localhost:27017/quizapp

📊 API Endpoints (CRUD Completed)
Authentication

POST /api/register

POST /api/login

👨‍🏫 Teacher CRUD
Quizzes

POST /api/quizzes

GET /api/quizzes

PUT /api/quizzes/:id

DELETE /api/quizzes/:id

Students

POST /api/students

PUT /api/students/:id

DELETE /api/students/:id

Courses

POST /api/courses

GET /api/courses

PUT /api/courses/:id

DELETE /api/courses/:id

👨‍🎓 Student CRUD
Quiz Attempts

GET /api/quiz-attempts

POST /api/quiz-attempt

DELETE /api/quiz-attempt/:id

Settings / Profile

PUT /api/student/profile

Test API

GET /api — Check backend running

🎨 UI/UX Enhancements

Complete dashboards

CRUD forms for all modules

Glassmorphism UI

Smooth animations

Tables for quizzes, students, courses, history

Success/error notifications

Auto scroll to top

Loading states everywhere

Search filters for teachers

🔒 Security Features

Role-based authentication

Protected routes (frontend + backend)

Auto logout after 30 minutes

Password hashing with bcryptjs

Session persistence using localStorage

Input validation

📈 Performance Features

Optimized dashboard rendering

Fast API responses

Loading indicators

Error boundaries

Form validation

🐛 Troubleshooting
❌ Backend Not Responding

Check: http://localhost:5000/api

❌ MongoDB Not Connecting

Confirm Compass connected to localhost:27017

❌ Frontend Errors
rm -rf node_modules package-lock.json
npm install

❌ CRUD Not Working

Check Network tab

Verify API endpoint

Ensure backend running

🙏 Acknowledgments

React.js Community

Tailwind CSS

MongoDB

Vite

Express.js
