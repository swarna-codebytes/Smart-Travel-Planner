import { useState, useEffect } from 'react';
import './App.css';
import 'leaflet/dist/leaflet.css';
import MapView from './MapView';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import Weather from './Weather';
import TravelGroups from './TravelGroups';
import Emergency from './Emergency';


// Budget Planner component: manages expenses for one selected trip.
function BudgetPlanner({ trip, token }) {
  const [isOpen, setIsOpen] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({
    budget: Number(trip.budget || 0),
    total_spent: 0,
    remaining: Number(trip.budget || 0)
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState('');
  const [expenseForm, setExpenseForm] = useState({
    expense_name: '',
    category: 'Other',
    amount: '',
    expense_date: ''
  });

  async function loadExpenses() {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/expenses/${trip.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to load expenses.');
      setExpenses(data.expenses || []);
      setSummary(data.summary || { budget: Number(trip.budget || 0), total_spent: 0, remaining: Number(trip.budget || 0) });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen) loadExpenses();
  }, [isOpen, trip.id, token]);

  function handleExpenseChange(e) {
    setExpenseForm({ ...expenseForm, [e.target.name]: e.target.value });
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch(`http://localhost:5000/api/expenses/${trip.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ ...expenseForm, amount: Number(expenseForm.amount) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to add expense.');
      setExpenseForm({ expense_name: '', category: 'Other', amount: '', expense_date: '' });
      await loadExpenses();
      setMessage('Expense added successfully!');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteExpense(expenseId) {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    setDeletingId(expenseId);
    setMessage('');
    try {
      const response = await fetch(`http://localhost:5000/api/expenses/${trip.id}/${expenseId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to delete expense.');
      await loadExpenses();
      setMessage('Expense deleted successfully!');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  const budget = Number(summary.budget || 0);
  const spent = Number(summary.total_spent || 0);
  const remaining = Number(summary.remaining || 0);
  const percentage = budget > 0 ? (spent / budget) * 100 : 0;

  return (
    <div className="budget-planner">
      <button type="button" className="budget-toggle-button" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? 'Close Budget Planner' : '💰 Budget Planner'}
      </button>

      {isOpen && (
        <div className="budget-planner-content">
          <h3>Budget Planner</h3>
          <p className="budget-trip-name">{trip.trip_name}</p>
          {message && <p className="budget-message" role="status">{message}</p>}

          {loading ? <p>Loading expenses...</p> : (
            <>
              <div className="budget-summary-grid">
                <div className="budget-summary-card"><span>Total Budget</span><strong>₹{budget.toLocaleString('en-IN')}</strong></div>
                <div className="budget-summary-card"><span>Total Spent</span><strong>₹{spent.toLocaleString('en-IN')}</strong></div>
                <div className="budget-summary-card"><span>Remaining</span><strong className={remaining < 0 ? 'budget-over' : ''}>₹{remaining.toLocaleString('en-IN')}</strong></div>
              </div>

              <div className="budget-progress-section">
                <div className="budget-progress-label"><span>Budget Used</span><strong>{percentage.toFixed(1)}%</strong></div>
                <div className="budget-progress-track">
                  <div className={`budget-progress-fill ${percentage > 100 ? 'over-budget' : ''}`} style={{ width: `${Math.min(percentage, 100)}%` }} />
                </div>
                {spent > budget && <p className="budget-warning">You have exceeded your trip budget.</p>}
              </div>

              <div className="expense-form-section">
                <h4>Add New Expense</h4>
                <form onSubmit={handleAddExpense}>
                  <label htmlFor={`expense-name-${trip.id}`}>Expense Name</label>
                  <input id={`expense-name-${trip.id}`} type="text" name="expense_name" placeholder="Example: Hotel Booking" value={expenseForm.expense_name} onChange={handleExpenseChange} required />

                  <label htmlFor={`expense-category-${trip.id}`}>Category</label>
                  <select id={`expense-category-${trip.id}`} name="category" value={expenseForm.category} onChange={handleExpenseChange} required>
                    <option value="Accommodation">Accommodation</option>
                    <option value="Food">Food</option>
                    <option value="Transport">Transport</option>
                    <option value="Activities">Activities</option>
                    <option value="Other">Other</option>
                  </select>

                  <label htmlFor={`expense-amount-${trip.id}`}>Amount (₹)</label>
                  <input id={`expense-amount-${trip.id}`} type="number" name="amount" placeholder="Enter amount" min="0.01" step="0.01" value={expenseForm.amount} onChange={handleExpenseChange} required />

                  <label htmlFor={`expense-date-${trip.id}`}>Expense Date</label>
                  <input id={`expense-date-${trip.id}`} type="date" name="expense_date" value={expenseForm.expense_date} onChange={handleExpenseChange} />

                  <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add Expense'}</button>
                </form>
              </div>

              <div className="expense-list-section">
                <h4>Expense History</h4>
                {expenses.length === 0 ? <p>No expenses added yet.</p> : expenses.map(expense => (
                  <div className="expense-item" key={expense.id}>
                    <div className="expense-item-details">
                      <strong>{expense.expense_name}</strong>
                      <span>{expense.category}</span>
                      <span>{expense.expense_date ? String(expense.expense_date).slice(0, 10) : 'Date not specified'}</span>
                    </div>
                    <div className="expense-item-actions">
                      <strong>₹{Number(expense.amount).toLocaleString('en-IN')}</strong>
                      <button type="button" disabled={deletingId === expense.id} onClick={() => handleDeleteExpense(expense.id)}>{deletingId === expense.id ? 'Deleting...' : 'Delete'}</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function App() {
  const [page, setPage] = useState('home');

  // Authentication states
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [token, setToken] = useState(null);

  // Dashboard states
  const [destinations, setDestinations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [tripLoading, setTripLoading] = useState(false);
  // Trip recommendation states
const [recommendationBudget, setRecommendationBudget] = useState('12000');
const [recommendationInterest, setRecommendationInterest] = useState('beaches');
const [recommendations, setRecommendations] = useState([]);
const [recommendationLoading, setRecommendationLoading] = useState(false);
const [recommendationMessage, setRecommendationMessage] = useState('');
// Smart Budget Optimization states
const [optimizationBudget, setOptimizationBudget] = useState('12000');
const [optimizationDestinationId, setOptimizationDestinationId] = useState('2');
const [optimizationResult, setOptimizationResult] = useState(null);
const [optimizationLoading, setOptimizationLoading] = useState(false);
const [optimizationMessage, setOptimizationMessage] = useState('');

  // Track which trip is being edited
  const [editingTripId, setEditingTripId] = useState(null);

  // Create and edit trip form
  const [tripForm, setTripForm] = useState({
    trip_name: '',
    destination_id: '',
    start_date: '',
    end_date: '',
    budget: ''
  });

  const API_URL = 'http://localhost:5000/api/auth';
  const TRIP_API_URL = 'http://localhost:5000/api/trips';
  const DESTINATION_API_URL = 'http://localhost:5000/api/destinations';

// Generate PDF Travel Itinerary
function generateTripPDF(trip) {
  const doc = new jsPDF();

  // PDF heading
  doc.setFontSize(22);
  doc.setTextColor(15, 139, 128);
  doc.text('TravelMate - Travel Itinerary', 20, 25);

  // User details
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);

  doc.text(`Prepared for: ${loggedInUser?.name || 'Traveler'}`, 20, 40);

  // Trip details
  doc.setFontSize(15);
  doc.setTextColor(30, 60, 60);
  doc.text('Trip Details', 20, 55);

  autoTable(doc, {
    startY: 62,
    theme: 'grid',
    head: [['Information', 'Details']],
    body: [
      ['Trip Name', trip.trip_name || 'Not available'],
      ['Destination', trip.destination_name || 'Not selected'],
      ['Country', trip.country || 'Not available'],
      ['Start Date', formatDateForInput(trip.start_date)],
      ['End Date', formatDateForInput(trip.end_date)],
      [
        'Travel Budget',
        `INR ${Number(trip.budget || 0).toLocaleString('en-IN')}`
      ]
    ],
    headStyles: {
      fillColor: [15, 139, 128]
    }
  });

  // Footer
  const finalY = doc.lastAutoTable.finalY + 15;

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);

  doc.text(
    'Thank you for planning your journey with TravelMate!',
    20,
    finalY
  );

  // Download PDF
  const fileName = (trip.trip_name || 'Travel_Itinerary')
    .replace(/[^a-z0-9_-]/gi, '_');

  doc.save(`${fileName}_Itinerary.pdf`);
}


// Generate Smart Budget Optimization
async function handleBudgetOptimization(e) {
  e.preventDefault();

  setOptimizationLoading(true);
  setOptimizationMessage('');
  setOptimizationResult(null);

  try {
    const response = await fetch(
      `http://localhost:5000/api/budget-optimization?budget=${encodeURIComponent(optimizationBudget)}&destinationId=${encodeURIComponent(optimizationDestinationId)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || 'Unable to optimize your budget.'
      );
    }

    setOptimizationResult(data);
    setOptimizationMessage(
      'Budget optimization completed successfully!'
    );

  } catch (error) {
    setOptimizationMessage(
      error.message || 'Unable to connect to the server.'
    );

  } finally {
    setOptimizationLoading(false);
  }
}

  // Generate destination recommendations
async function handleGetRecommendations(e) {
  e.preventDefault();

  setRecommendationLoading(true);
  setRecommendationMessage('');
  setRecommendations([]);

  try {
    const response = await fetch(
      `http://localhost:5000/api/recommendations?budget=${encodeURIComponent(recommendationBudget)}&interest=${encodeURIComponent(recommendationInterest)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to get recommendations.');
    }

    setRecommendations(data.recommendations || []);
    setRecommendationMessage('Recommendations generated successfully!');

  } catch (error) {
    setRecommendationMessage(error.message || 'Unable to connect to the server.');

  } finally {
    setRecommendationLoading(false);
  }
}

  // Format database dates for date inputs
  function formatDateForInput(date) {
    if (!date) return '';

    return String(date).slice(0, 10);
  }

  // Authentication form changes
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  // Registration and Login
  async function handleSubmit(e) {
    e.preventDefault();

    setMessage('');
    setLoading(true);

    const endpoint =
      page === 'register' ? '/register' : '/login';

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong.');
      }

      if (page === 'register') {
        setMessage(
          'Registration successful! You can now log in.'
        );

        setForm({
          name: '',
          email: '',
          password: ''
        });

      } else {
        setLoggedInUser(data.user);
       setToken( data.token);

        setForm({
          name: '',
          email: '',
          password: ''
        });

        setMessage(
          `Welcome, ${data.user.name}! Login successful.`
        );

        setPage('home');
      }

    } catch (error) {
      setMessage(
        error.message || 'Unable to connect to the server.'
      );

    } finally {
      setLoading(false);
    }
  }

  // Change pages
  function changePage(nextPage) {
    setPage(nextPage);
    setMessage('');
    setEditingTripId(null);

    setTripForm({
      trip_name: '',
      destination_id: '',
      start_date: '',
      end_date: '',
      budget: ''
    });

    setForm({
      name: '',
      email: '',
      password: ''
    });
  }

  // Logout
  function logout() {
    setLoggedInUser(null);
    setToken(null);

    setDestinations([]);
    setTrips([]);

    setEditingTripId(null);
    setPage('home');
    setMessage('');

    setTripForm({
      trip_name: '',
      destination_id: '',
      start_date: '',
      end_date: '',
      budget: ''
    });

    setForm({
      name: '',
      email: '',
      password: ''
    });
  }

  // Load destinations and user's trips
  useEffect(() => {
    
if (
  page !== 'dashboard' &&
  page !== 'budgetOptimization' &&
  page !== 'map' &&
  page !== 'weather' &&
  page !== 'travelGroups' ||
  !token
) {
  return;
}

    let active = true;

    async function loadDashboard() {
      setDashboardLoading(true);
      setMessage('');

      try {
        const [destinationResponse, tripResponse] =
          await Promise.all([
            fetch(DESTINATION_API_URL),

            fetch(TRIP_API_URL, {
              headers: {
                Authorization: `Bearer ${token}`
              }
            })
          ]);

        const destinationData =
          await destinationResponse.json();

        const tripData =
          await tripResponse.json();

        if (!destinationResponse.ok) {
          throw new Error(
            destinationData.message ||
            'Unable to load destinations.'
          );
        }

        if (!tripResponse.ok) {
          throw new Error(
            tripData.message ||
            'Unable to load your trips.'
          );
        }

        if (active) {
          setDestinations(
            destinationData.destinations || []
          );

          setTrips(tripData.trips || []);
        }

      } catch (error) {
        if (active) {
          setMessage(error.message);
        }

      } finally {
        if (active) {
          setDashboardLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };

  }, [page, token]);
  // Load destinations and user's trips
useEffect(() => {
  // YOUR EXISTING CODE REMAINS HERE
  // Do not delete or modify it.
}, [page, token]);


// Load destinations for the homepage
useEffect(() => {
  let active = true;

  async function loadHomeDestinations() {
    try {
      const response = await fetch(DESTINATION_API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to load destinations.'
        );
      }

      if (active) {
        setDestinations(data.destinations || []);
      }

    } catch (error) {
      console.error(
        'Homepage destination loading error:',
        error
      );
    }
  }

  loadHomeDestinations();

  return () => {
    active = false;
  };

}, []);
  

  // Trip form changes
  function handleTripChange(e) {
    setTripForm({
      ...tripForm,
      [e.target.name]: e.target.value
    });
  }

  // Reset trip form
  function resetTripForm() {
    setTripForm({
      trip_name: '',
      destination_id: '',
      start_date: '',
      end_date: '',
      budget: ''
    });

    setEditingTripId(null);
  }

  // Refresh saved trips
  async function refreshTrips() {
    const response = await fetch(TRIP_API_URL, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || 'Unable to refresh your trips.'
      );
    }

    setTrips(data.trips || []);
  }

  // Create or update a trip
  async function handleTripSubmit(e) {
    e.preventDefault();

    setMessage('');
    setTripLoading(true);

    try {
      const isEditing = editingTripId !== null;

      const url = isEditing
        ? `${TRIP_API_URL}/${editingTripId}`
        : TRIP_API_URL;

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',

        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },

        body: JSON.stringify({
          trip_name: tripForm.trip_name,
          destination_id: Number(tripForm.destination_id),
          start_date: tripForm.start_date,
          end_date: tripForm.end_date,
          budget: Number(tripForm.budget)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          (isEditing
            ? 'Unable to update trip.'
            : 'Unable to create trip.')
        );
      }

      await refreshTrips();

      resetTripForm();

      setMessage(
        isEditing
          ? 'Trip updated successfully!'
          : 'Trip created successfully!'
      );

    } catch (error) {
      setMessage(error.message);

    } finally {
      setTripLoading(false);
    }
  }

  // Start editing a trip
  function handleEditTrip(trip) {
    setEditingTripId(trip.id);

    setTripForm({
      trip_name: trip.trip_name,
      destination_id: String(trip.destination_id || ''),
      start_date: formatDateForInput(trip.start_date),
      end_date: formatDateForInput(trip.end_date),
      budget: String(trip.budget)
    });

    setMessage('');

    // Scroll to the form
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  // Delete a trip
  async function handleDeleteTrip(tripId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this trip? This action cannot be undone.'
    );

    if (!confirmed) {
      return;
    }

    setMessage('');

    try {
      const response = await fetch(
        `${TRIP_API_URL}/${tripId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to delete trip.'
        );
      }

      if (editingTripId === tripId) {
        resetTripForm();
      }

      await refreshTrips();

      setMessage('Trip deleted successfully!');

    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="app">

      
{/* NAVIGATION BAR */}

<nav className="navbar">

  <h2
    className="logo"
    onClick={() => changePage('home')}
  >
    TravelMate
  </h2>

  <div className="nav-links">

    <button
      className={`nav-button ${page === 'home' ? 'active' : ''}`}
      onClick={() => changePage('home')}
    >
      Home
    </button>

    {loggedInUser ? (
      <>

        <button
          className={`nav-button ${page === 'dashboard' ? 'active' : ''}`}
          onClick={() => changePage('dashboard')}
        >
          Dashboard
        </button>

        <button
          className={`nav-button ${page === 'recommendations' ? 'active' : ''}`}
          onClick={() => changePage('recommendations')}
        >
          Recommendations
        </button>

        <button
          className={`nav-button ${page === 'travelGroups' ? 'active' : ''}`}
          onClick={() => changePage('travelGroups')}
        >
          Travel Groups
        </button>

        <button
          className={`nav-button ${page === 'emergency' ? 'active' : ''}`}
          onClick={() => changePage('emergency')}
        >
          Emergency
        </button>

        <button
          className={`nav-button ${page === 'budgetOptimization' ? 'active' : ''}`}
          onClick={() => changePage('budgetOptimization')}
        >
          Budget
        </button>

        <button
          className={`nav-button ${page === 'map' ? 'active' : ''}`}
          onClick={() => changePage('map')}
        >
          Travel Map
        </button>

        <button
          className={`nav-button ${page === 'weather' ? 'active' : ''}`}
          onClick={() => changePage('weather')}
        >
          Weather
        </button>

        <span className="welcome-user">
          Hi, {loggedInUser.name}
        </span>

        <button
          className="logout-button"
          onClick={logout}
        >
          Logout
        </button>

      </>
    ) : (
      <>

        <button
          className="nav-button"
          onClick={() => changePage('login')}
        >
          Login
        </button>

        <button
          className="nav-register"
          onClick={() => changePage('register')}
        >
          Register
        </button>

      </>
    )}

  </div>

</nav>


      {/* HOME PAGE */}

      {page === 'home' && (
        <div className="home-page-animated">

<section className="home-hero">

  {/* FOUR BACKGROUND SLIDES */}
  <div className="hero-slideshow">

    <img
      className="hero-slide hero-slide-1"
      src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920"
      alt=""
    />

    <img
      className="hero-slide hero-slide-2"
      src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1920"
      alt=""
    />

    <img
      className="hero-slide hero-slide-3"
      src="https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1920"
      alt=""
    />

    <img
      className="hero-slide hero-slide-4"
      src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1920"
      alt=""
    />

  </div>

  <div className="hero-overlay">

    <div className="hero-content">

      <span className="hero-tag">
        YOUR JOURNEY STARTS HERE
      </span>

      <h1>
        Discover the World,
        <br />
        One Journey at a Time.
      </h1>

      <p>
        Explore amazing destinations, plan your budget
        and create unforgettable travel experiences
        with TravelMate.
      </p>

      {loggedInUser ? (
        <button
          className="primary-hero-btn"
          onClick={() => changePage('dashboard')}
        >
          Start Planning
        </button>
      ) : (
        <button
          className="primary-hero-btn"
          onClick={() => changePage('register')}
        >
          Start Your Journey →
        </button>
      )}

    </div>

  </div>

</section>

          {/* Welcome Section */}

          <section className="welcome-section">

            <div>
              <span className="section-tag">
                TRAVEL SMARTER
              </span>

              <h2>
                Your Next Adventure
                <br />
                Begins with TravelMate
              </h2>
            </div>

            <p>
              Everything you need to plan a memorable trip,
              from choosing destinations to managing your
              travel expenses.
            </p>

          </section>

          
{/* POPULAR DESTINATIONS */}

<section className="destinations-section">

  <div className="section-heading">
    <div>
      <span className="section-tag">
        EXPLORE INDIA
      </span>

      <h2>Popular Destinations</h2>

      <p>
        Find inspiration for your next holiday.
      </p>
    </div>
  </div>

  <div className="destination-grid">

    {destinations.map((destination) => {

      const destinationImages = {
        Goa: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800",
        Manali: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800",
        Jaipur: "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?w=800",
        Kerala: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800",
        Udaipur: "https://commons.wikimedia.org/wiki/Special:FilePath/Udaipur_-_City_Palace.jpg?width=800",
        Ooty: "https://ak-d.tripcdn.com/images/1mi1h12000s5h3oy66DA6_R_600_400_R5_Q90.jpg",
        Darjeeling: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800",
        Agra: "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800",
        Rishikesh: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800",
        Mumbai: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800",
        Delhi: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800",
        Mysuru: "https://images.unsplash.com/photo-1659126574791-13313aa424bd?w=800",
        Varanasi: "https://commons.wikimedia.org/wiki/Special:FilePath/Varanasi%20ganga.jpg?width=800",
        Hyderabad: "https://commons.wikimedia.org/wiki/Special:FilePath/Charminar%20in%20Hyderabad%2C%20India.jpg?width=800",
        "Andaman Islands": "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?w=800"
      };

      return (
        <div
          className="destination-card"
          key={destination.id}
        >

          <img
            src={
              destinationImages[destination.name] ||
              "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800"
            }
            alt={`${destination.name}, ${destination.country}`}
          />

          <div className="destination-info">

            <span>EXPLORE DESTINATION</span>

            <h3>
              {destination.name}, {destination.country}
            </h3>

            <p>
              {destination.description}
            </p>

            <p>
              Estimated Budget: ₹
              {Number(destination.estimated_cost).toLocaleString("en-IN")}
            </p>

          </div>

        </div>
      );
    })}

  </div>

</section>


          {/* Features */}

          <section className="smart-features">

            <div className="features-title">

              <span className="section-tag">
                WHY TRAVELMATE?
              </span>

              <h2>
                Everything for a Smarter Journey
              </h2>

              <p>
                Powerful travel-planning tools in one place.
              </p>

            </div>

            
<div className="modern-feature-grid">

  <div
    className="modern-feature-card"
    onClick={() => changePage('recommendations')}
  >
    <div className="feature-icon">✈️</div>
    <h3>Smart Trip Recommendations</h3>
    <p>
      Discover destinations based on your interests
      and travel preferences.
    </p>
  </div>

  <div
    className="modern-feature-card"
    onClick={() => changePage('budgetOptimization')}
  >
    <div className="feature-icon">💰</div>
    <h3>Budget Optimization</h3>
    <p>
      Estimate expenses and find ways to save
      money during your journey.
    </p>
  </div>

  <div
    className="modern-feature-card"
    onClick={() => changePage('map')}
  >
    <div className="feature-icon">🗺️</div>
    <h3>Interactive Maps</h3>
    <p>
      Explore destinations and discover nearby
      attractions.
    </p>
  </div>

  <div
    className="modern-feature-card"
    onClick={() => changePage('dashboard')}
  >
    <div className="feature-icon">📄</div>
    <h3>PDF Itinerary</h3>
    <p>
      Manage your trips and download your travel
      plans in PDF format.
    </p>
  </div>

  <div
    className="modern-feature-card"
    onClick={() => changePage('weather')}
  >
    <div className="feature-icon">🌤️</div>
    <h3>Weather Updates</h3>
    <p>
      Check weather forecasts before visiting
      your destination.
    </p>
  </div>

  <div
    className="modern-feature-card"
    onClick={() => changePage('travelGroups')}
  >
    <div className="feature-icon">👥</div>
    <h3>Group Travel</h3>
    <p>
      Organize trips and collaborate with
      your friends.
    </p>
  </div>

  <div
    className="modern-feature-card"
    onClick={() => changePage('emergency')}
  >
    <div className="feature-icon">🚑</div>
    <h3>Emergency Assistance</h3>
    <p>
      Access useful emergency information
      while travelling.
    </p>
  </div>

</div>

          </section>

          {/* Bottom CTA */}

          <section className="bottom-cta">

            <h2>
              Ready to Explore Somewhere New?
            </h2>

            <p>
              Your next unforgettable journey is just a plan away.
            </p>

            <button
              onClick={() =>
                changePage(
                  loggedInUser ? 'dashboard' : 'register'
                )
              }
            >
              Plan Your Trip →
            </button>

          </section>

        </div>
      )}

      {/* LOGIN AND REGISTER */}

      {(page === 'register' || page === 'login') && (

        <section className="auth-section">

          <div className="auth-card">

            <h2>
              {page === 'register'
                ? 'Create Your Account'
                : 'Welcome Back'}
            </h2>

            <p className="auth-description">
              {page === 'register'
                ? 'Register to start planning your journeys.'
                : 'Login to continue your travel journey.'}
            </p>

            <form onSubmit={handleSubmit}>

              {page === 'register' && (
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              )}

              <input
                type="email"
                name="email"
                placeholder="Email Address"
                value={form.email}
                onChange={handleChange}
                required
              />

              <input
                type="password"
                name="password"
                placeholder="Password (minimum 8 characters)"
                value={form.password}
                onChange={handleChange}
                minLength={8}
                required
              />

              <button
                type="submit"
                disabled={loading}
              >
                {loading
                  ? 'Please wait...'
                  : page === 'register'
                    ? 'Register'
                    : 'Login'}
              </button>

            </form>

            {message && (
              <p className="auth-message">
                {message}
              </p>
            )}

            <p className="auth-switch">

              {page === 'register'
                ? 'Already have an account? '
                : "Don't have an account? "}

              <button
                type="button"
                onClick={() =>
                  changePage(
                    page === 'register' ? 'login' : 'register'
                  )
                }
              >
                {page === 'register' ? 'Login' : 'Register'}
              </button>

            </p>

          </div>
        </section>

      )}
{/* TRIP RECOMMENDATIONS PAGE */}
{page === 'recommendations' && loggedInUser && (
  <section className="recommendations-section">
    <div className="recommendations-container">

      <div className="recommendations-heading">
        <span className="section-tag">SMART TRAVEL SUGGESTIONS</span>
        <h1>Find Your Perfect Destination</h1>
        <p>
          Enter your budget and choose your interests.
          We will suggest destinations that match your preferences.
        </p>
      </div>

      <form
        className="recommendation-form"
        onSubmit={handleGetRecommendations}
      >
        <label htmlFor="recommendation-budget">
          Your Total Budget (₹)
        </label>

        <input
          id="recommendation-budget"
          type="number"
          min="1"
          value={recommendationBudget}
          onChange={(e) => setRecommendationBudget(e.target.value)}
          required
        />

        <label htmlFor="recommendation-interest">
          Choose Your Interest
        </label>

        <select
          id="recommendation-interest"
          value={recommendationInterest}
          onChange={(e) => setRecommendationInterest(e.target.value)}
        >
          <option value="beaches">Beaches</option>
          <option value="mountains">Mountains</option>
          <option value="adventure">Adventure</option>
          <option value="history">History</option>
          <option value="culture">Culture</option>
          <option value="nature">Nature</option>
          <option value="food">Food</option>
        </select>

        <button type="submit" disabled={recommendationLoading}>
          {recommendationLoading
            ? 'Finding Destinations...'
            : 'Find Recommendations'}
        </button>
      </form>

      {recommendationMessage && (
        <p className="recommendation-message" role="status">
          {recommendationMessage}
        </p>
      )}

      {recommendations.length > 0 && (
        <div className="recommendation-results">
          <h2>Recommended Destinations</h2>

          <div className="recommendation-grid">
            {recommendations.map((destination) => (
              <article
                className="recommendation-card"
                key={destination.id}
              >
                <div className="recommendation-card-top">
                  <h3>
                    {destination.name}, {destination.country}
                  </h3>

                  <span
                    className={
                      destination.within_budget
                        ? 'within-budget'
                        : 'over-budget'
                    }
                  >
                    {destination.within_budget
                      ? 'Within Budget'
                      : 'Over Budget'}
                  </span>
                </div>

                <p>{destination.description}</p>

                <strong>
                  Estimated Cost: ₹
                  {Number(destination.estimated_cost).toLocaleString('en-IN')}
                </strong>

                <p className="recommendation-reason">
                  {destination.reason}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      <button
        className="recommendations-back-button"
        onClick={() => changePage('dashboard')}
      >
        Back to Dashboard
      </button>

    </div>
  </section>
)}
{/* SMART BUDGET OPTIMIZATION */}
{page === 'budgetOptimization' && loggedInUser && (
  <section className="dashboard-section budget-optimization-section">
    <div className="dashboard-heading">
      <h1>Smart Budget Optimization</h1>
      <p>Find destinations that match your travel budget.</p>
    </div>

    <div className="trip-form-card">
      <form onSubmit={handleBudgetOptimization}>
        <div className="form-group">
          <label>Enter Your Travel Budget (₹)</label>
          <input
            type="number"
            min="1"
            value={optimizationBudget}
            onChange={(e) => setOptimizationBudget(e.target.value)}
            placeholder="Enter your budget"
            required
          />
        </div>

        <div className="form-group">
          <label>Select Your Destination</label>
          <select
            value={optimizationDestinationId}
            onChange={(e) =>
              setOptimizationDestinationId(e.target.value)
            }
            required
          >
            <option value="">Select a destination</option>

            {destinations.map((destination) => (
              <option key={destination.id} value={destination.id}>
                {destination.name} - ₹
                {Number(destination.estimated_cost).toLocaleString('en-IN')}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={optimizationLoading}>
          {optimizationLoading
            ? 'Optimizing...'
            : 'Optimize My Budget'}
        </button>
      </form>

      {optimizationMessage && (
        <p className="success-message">{optimizationMessage}</p>
      )}
    </div>

    {optimizationResult && (
      <div className="optimization-results">
        <h2>Budget Analysis</h2>

        <div className="trip-form-card">
          <h3>
            {optimizationResult.current_destination?.name}
          </h3>

          <p>
            Your Budget: ₹
            {Number(optimizationResult.selected_budget).toLocaleString('en-IN')}
          </p>

          <p>
            Estimated Destination Cost: ₹
            {Number(
              optimizationResult.current_destination?.estimated_cost || 0
            ).toLocaleString('en-IN')}
          </p>

          <h3>
            {optimizationResult.budget_difference < 0
              ? `You are over budget by ₹${Math.abs(
                  optimizationResult.budget_difference
                ).toLocaleString('en-IN')}`
              : `You have ₹${optimizationResult.budget_difference.toLocaleString('en-IN')} remaining`}
          </h3>
        </div>

        <h2>Affordable Destinations</h2>

        <div className="trip-list">
          {optimizationResult.affordable_destinations.length > 0 ? (
            optimizationResult.affordable_destinations.map((destination) => (
              <div className="trip-card" key={destination.id}>
                <h3>{destination.name}</h3>
                <p>{destination.description}</p>
                <p>Country: {destination.country}</p>
                <strong>
                  Estimated Cost: ₹
                  {Number(destination.estimated_cost).toLocaleString('en-IN')}
                </strong>
              </div>
            ))
          ) : (
            <p>No destinations are available within your budget.</p>
          )}
        </div>

        <h2>Cheaper Alternatives</h2>

        <div className="trip-list">
          {optimizationResult.cheaper_alternatives.length > 0 ? (
            optimizationResult.cheaper_alternatives.map((destination) => (
              <div className="trip-card" key={destination.id}>
                <h3>{destination.name}</h3>
                <p>{destination.description}</p>
                <strong>
                  Estimated Cost: ₹
                  {Number(destination.estimated_cost).toLocaleString('en-IN')}
                </strong>
                <p>
                  Potential Savings: ₹
                  {Number(destination.potential_savings).toLocaleString('en-IN')}
                </p>
              </div>
            ))
          ) : (
            <p>No cheaper alternatives found.</p>
          )}
        </div>
      </div>
    )}
  </section>
)}
{/* INTERACTIVE TRAVEL MAP */}
{page === 'map' && loggedInUser && (
  <section className="dashboard-section map-animated-section">
    <div className="dashboard-heading">
      <h1>Interactive Travel Map</h1>
      <p>
        Explore your available travel destinations on the map.
        Click on a marker to view destination details.
      </p>
    </div>

    <div className="trip-form-card">
      <MapView destinations={destinations} />
    </div>

    <h2>Available Destinations</h2>

    <div className="trip-list">
      {destinations.map((destination) => (
        <div className="trip-card" key={destination.id}>
          <h3>{destination.name}</h3>

          <p>{destination.description}</p>

          <p>Country: {destination.country}</p>

          <strong>
            Estimated Cost: ₹
            {Number(destination.estimated_cost).toLocaleString('en-IN')}
          </strong>
        </div>
      ))}
    </div>
  </section>
)}
{/* WEATHER FORECAST PAGE */}
{page === 'weather' && loggedInUser && (
  <section className="dashboard-section weather-animated-section">
    <div className="dashboard-heading">
      <h1>Weather Forecast</h1>
      <p>
        Check current weather and 7-day forecasts
        for your travel destinations.
      </p>
    </div>

    <div className="trip-form-card">
      <Weather />
    </div>
  </section>
)}

{/* TRAVEL GROUPS PAGE */}
{page === 'travelGroups' && loggedInUser && (
  <section className="travel-groups-animated-section">
    <TravelGroups
      token={token}
      trips={trips}
    />
  </section>
)}

{/* EMERGENCY INFORMATION PAGE */}
{page === 'emergency' && loggedInUser && (
  <section className="emergency-animated-section">
    <Emergency />
  </section>
)}


{/* TRIP MANAGEMENT DASHBOARD */}

      {page === 'dashboard' && (

        <section className="dashboard-section weather-animated-section">

          <div className="dashboard-heading">

            <span className="section-tag">
              YOUR TRAVEL SPACE
            </span>

            <h1>
              Welcome, {loggedInUser?.name}!
            </h1>

            <p>
              Plan your next adventure and manage all your trips
              in one place.
            </p>

          </div>

          {message && (
            <p className="dashboard-message">
              {message}
            </p>
          )}

          {/* Create or Edit Trip Form */}

          <div className="trip-form-card">

            <h2>
              {editingTripId !== null
                ? 'Edit Your Trip'
                : 'Create a New Trip'}
            </h2>

            <form onSubmit={handleTripSubmit}>

              <label>Trip Name</label>

              <input
                type="text"
                name="trip_name"
                placeholder="Example: Family Vacation"
                value={tripForm.trip_name}
                onChange={handleTripChange}
                required
              />

              <label>Select Destination</label>

              <select
                name="destination_id"
                value={tripForm.destination_id}
                onChange={handleTripChange}
                required
              >

                <option value="">
                  Choose a destination
                </option>

                {destinations.map((destination) => (
                  <option
                    key={destination.id}
                    value={destination.id}
                  >
                    {destination.name}, {destination.country}
                  </option>
                ))}

              </select>

              <label>Start Date</label>

              <input
                type="date"
                name="start_date"
                value={tripForm.start_date}
                onChange={handleTripChange}
                required
              />

              <label>End Date</label>

              <input
                type="date"
                name="end_date"
                value={tripForm.end_date}
                onChange={handleTripChange}
                min={tripForm.start_date || undefined}
                required
              />

              <label>Travel Budget (₹)</label>

              <input
                type="number"
                name="budget"
                placeholder="Enter your budget"
                value={tripForm.budget}
                onChange={handleTripChange}
                min="0"
                step="0.01"
                required
              />

              <button
                type="submit"
                disabled={tripLoading}
              >
                {tripLoading
                  ? 'Please wait...'
                  : editingTripId !== null
                    ? 'Update Trip'
                    : 'Create Trip'}
              </button>

              {editingTripId !== null && (
                <button
                  type="button"
                  className="cancel-edit-button"
                  onClick={resetTripForm}
                >
                  Cancel Editing
                </button>
              )}

            </form>

          </div>

          {/* My Saved Trips */}

          <div className="my-trips-section">

            <h2>My Trips</h2>

            {dashboardLoading ? (

              <p>Loading your trips...</p>

            ) : trips.length === 0 ? (

              <p>
                You haven't created any trips yet.
                Create your first trip above!
              </p>

            ) : (

              <div className="my-trips-grid">

                {trips.map((trip) => (

                  <div
                    className="my-trip-card"
                    key={trip.id}
                  >

                    <h3>{trip.trip_name}</h3>

                    <p>
                      <strong>Destination:</strong>{' '}
                      {trip.destination_name || 'Not selected'}
                      {trip.country ? `, ${trip.country}` : ''}
                    </p>

                    <p>
                      <strong>Start Date:</strong>{' '}
                      {formatDateForInput(trip.start_date)
                        .split('-')
                        .reverse()
                        .join('/')}
                    </p>

                    <p>
                      <strong>End Date:</strong>{' '}
                      {formatDateForInput(trip.end_date)
                        .split('-')
                        .reverse()
                        .join('/')}
                    </p>

                    <p>
                      <strong>Budget:</strong>{' '}
                      ₹{Number(trip.budget).toLocaleString('en-IN')}
                    </p>

                    {/* Edit and Delete Buttons */}

                    <div className="trip-action-buttons">

                      <button
                        type="button"
                        className="edit-trip-button"
                        onClick={() => handleEditTrip(trip)}
                      >
                        Edit Trip
                      </button>

                      <button
                        type="button"
                        className="delete-trip-button"
                        onClick={() => handleDeleteTrip(trip.id)}
                      >
                        Delete Trip
                      </button>
                      <button
  type="button"
  className="download-pdf-button"
  onClick={() => generateTripPDF(trip)}
>
  Download PDF
</button>

                    </div>

                    <BudgetPlanner trip={trip} token={token} />

                  </div>

                ))}

              </div>

            )}

          </div>

          <button
            className="back-home-button"
            onClick={() => changePage('home')}
          >
            Back to Home
          </button>

        </section>

      )}

      {/* FOOTER */}

      <footer className="footer">
        <p>
          © 2026 TravelMate | Smart Travel Planner
        </p>
      </footer>

    </div>
  );
}

export default App;