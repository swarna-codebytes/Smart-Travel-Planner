# 🌍 Smart Travel Planner

A full-stack web application designed to make travel planning easier, smarter, and more organized. Smart Travel Planner helps users discover destinations, manage trips, optimize budgets, explore maps, check weather forecasts, and plan group travel in one place.

## ✨ Features

### 1. Destination Recommendations
- Get personalized destination recommendations.
- Explore destinations based on interests.
- Find destinations that match your travel budget.
- View destination details and estimated costs.

### 2. Smart Budget Optimization
- Enter your available travel budget.
- Compare destination costs.
- Discover affordable alternative destinations.
- Identify potential savings.

### 3. Interactive Travel Maps
- Explore destinations using interactive maps.
- View destination locations and map markers.
- Navigate geographical information.

### 4. PDF Itinerary Generation
- Generate downloadable PDF trip itineraries.
- View trip information in a structured format.
- Keep a digital copy of planned trips.

### 5. Weather Forecast
- Check current weather conditions.
- View seven-day weather forecasts.
- Search weather information for travel destinations.

### 6. Travel Group Planner
- Create and manage travel groups.
- Add and manage group members.
- Organize group travel plans.

### 7. Emergency Information
- Access important emergency contact numbers in India.
- Find police, ambulance, fire, and women helpline numbers.
- View useful travel safety tips.

### 8. User Authentication and Trip Management
- User registration and login.
- Secure password hashing.
- JWT-based authentication.
- Create, view, update, and delete personal trips.
- Manage travel expenses.

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- React Leaflet
- Leaflet
- jsPDF

### Backend
- Node.js
- Express.js
- REST API
- MySQL
- MySQL2
- JSON Web Token (JWT)
- Bcrypt.js

### External Services
- OpenStreetMap – Map data
- Open-Meteo – Weather forecasts

## 📁 Project Structure

```text
Smart-Travel-Planner/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── BudgetPlanner.jsx
│   │   ├── Emergency.jsx
│   │   ├── MapView.jsx
│   │   ├── TravelGroups.jsx
│   │   └── Weather.jsx
│   ├── package.json
│   └── .gitignore
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── server.js
│   ├── package.json
│   └── .gitignore
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MySQL Server
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/swarna-codebytes/Smart-Travel-Planner.git
```

### Step 2: Navigate to the Project

```bash
cd Smart-Travel-Planner
```

### Step 3: Set Up the Database

1. Start your MySQL server.
2. Create a database named:

```sql
CREATE DATABASE smart_travel_planner;
```

3. Create the required database tables using the project's database setup SQL.
4. Configure your database connection details in the backend environment file.

### Step 4: Set Up the Backend

Open a terminal and navigate to the server folder:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the `server` folder.

Configure the database credentials and JWT secret using the environment variable names expected by the backend source code.

Start the backend:

```bash
npm start
```

Backend URL:

```text
http://localhost:5000
```

### Step 5: Set Up the Frontend

Open another terminal and navigate to the client folder:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

Open the frontend URL in your browser to use the application.

## 🔐 Security

- Passwords are hashed using Bcrypt.js.
- JWT is used for authentication.
- Database credentials and secret keys are stored in environment variables.
- Environment files are excluded from GitHub using `.gitignore`.

**Important:** Never upload your actual `.env` files, database passwords, or JWT secrets to GitHub.

## 🚀 Future Enhancements

- Integration with advanced AI-based travel assistance.
- Real-time hotel and flight booking integration.
- More advanced travel cost analysis.
- Additional destination information and travel activities.
- Improved mobile responsiveness.

## 🎯 Project Objective

The main objective of Smart Travel Planner is to provide an integrated travel planning platform that simplifies destination discovery, budget management, trip organization, and travel information access through a user-friendly web application.

## 👨‍💻 Author

**Smart Travel Planner Project**

GitHub Repository:  
https://github.com/swarna-codebytes/Smart-Travel-Planner

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
