
import { useEffect, useState } from 'react';

const EXPENSE_API_URL = 'http://localhost:5000/api/expenses';

function BudgetPlanner({ trip, token }) {
  const [isOpen, setIsOpen] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({
    budget: Number(trip.budget),
    total_spent: 0,
    remaining: Number(trip.budget)
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [expenseForm, setExpenseForm] = useState({
    expense_name: '',
    category: 'Other',
    amount: '',
    expense_date: ''
  });

  async function loadExpenses() {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(
        `${EXPENSE_API_URL}/${trip.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to load expenses.'
        );
      }

      setExpenses(data.expenses || []);
      setSummary(data.summary);

    } catch (error) {
      setMessage(error.message);

    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadExpenses();
    }
  }, [isOpen]);

  function handleChange(e) {
    setExpenseForm({
      ...expenseForm,
      [e.target.name]: e.target.value
    });
  }

  async function handleAddExpense(e) {
    e.preventDefault();

    setSaving(true);
    setMessage('');

    try {
      const response = await fetch(
        `${EXPENSE_API_URL}/${trip.id}`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },

          body: JSON.stringify({
            ...expenseForm,
            amount: Number(expenseForm.amount)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to add expense.'
        );
      }

      setExpenseForm({
        expense_name: '',
        category: 'Other',
        amount: '',
        expense_date: ''
      });

      await loadExpenses();

      setMessage('Expense added successfully!');

    } catch (error) {
      setMessage(error.message);

    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteExpense(expenseId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this expense?'
    );

    if (!confirmed) return;

    setMessage('');

    try {
      const response = await fetch(
        `${EXPENSE_API_URL}/${trip.id}/${expenseId}`,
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
          data.message || 'Unable to delete expense.'
        );
      }

      await loadExpenses();

      setMessage('Expense deleted successfully!');

    } catch (error) {
      setMessage(error.message);
    }
  }

  const budget = Number(summary.budget || 0);
  const spent = Number(summary.total_spent || 0);
  const remaining = Number(summary.remaining || 0);

  const percentage = budget > 0
    ? Math.min((spent / budget) * 100, 100)
    : 0;

  return (
    <div className="budget-planner">

      <button
        type="button"
        className="budget-toggle-button"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? 'Close Budget Planner' : '💰 Budget Planner'}
      </button>

      {isOpen && (
        <div className="budget-planner-content">

          <h3>Budget Planner</h3>

          <p className="budget-trip-name">
            {trip.trip_name}
          </p>

          {message && (
            <p className="budget-message">
              {message}
            </p>
          )}

          {loading ? (
            <p>Loading expenses...</p>
          ) : (
            <>
              <div className="budget-summary-grid">

                <div className="budget-summary-card">
                  <span>Total Budget</span>
                  <strong>
                    ₹{budget.toLocaleString('en-IN')}
                  </strong>
                </div>

                <div className="budget-summary-card">
                  <span>Total Spent</span>
                  <strong>
                    ₹{spent.toLocaleString('en-IN')}
                  </strong>
                </div>

                <div className="budget-summary-card">
                  <span>Remaining</span>
                  <strong className={
                    remaining < 0 ? 'budget-over' : ''
                  }>
                    ₹{remaining.toLocaleString('en-IN')}
                  </strong>
                </div>

              </div>

              <div className="budget-progress-section">

                <div className="budget-progress-label">
                  <span>Budget Used</span>
                  <strong>{percentage.toFixed(1)}%</strong>
                </div>

                <div className="budget-progress-track">
                  <div
                    className={`budget-progress-fill ${
                      spent > budget ? 'over-budget' : ''
                    }`}
                    style={{
                      width: `${percentage}%`
                    }}
                  />
                </div>

                {spent > budget && (
                  <p className="budget-warning">
                    You have exceeded your trip budget!
                  </p>
                )}

              </div>

              <div className="expense-form-section">

                <h4>Add New Expense</h4>

                <form onSubmit={handleAddExpense}>

                  <label>Expense Name</label>

                  <input
                    type="text"
                    name="expense_name"
                    placeholder="Example: Hotel Booking"
                    value={expenseForm.expense_name}
                    onChange={handleChange}
                    required
                  />

                  <label>Expense Category</label>

                  <select
                    name="category"
                    value={expenseForm.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="Accommodation">
                      Accommodation
                    </option>

                    <option value="Food">
                      Food
                    </option>

                    <option value="Transport">
                      Transport
                    </option>

                    <option value="Activities">
                      Activities
                    </option>

                    <option value="Other">
                      Other
                    </option>
                  </select>

                  <label>Amount (₹)</label>

                  <input
                    type="number"
                    name="amount"
                    placeholder="Enter amount"
                    value={expenseForm.amount}
                    onChange={handleChange}
                    min="0.01"
                    step="0.01"
                    required
                  />

                  <label>Expense Date</label>

                  <input
                    type="date"
                    name="expense_date"
                    value={expenseForm.expense_date}
                    onChange={handleChange}
                  />

                  <button
                    type="submit"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Add Expense'}
                  </button>

                </form>

              </div>

              <div className="expense-list-section">

                <h4>Expense History</h4>

                {expenses.length === 0 ? (
                  <p>No expenses added yet.</p>
                ) : (
                  expenses.map((expense) => (
                    <div
                      className="expense-item"
                      key={expense.id}
                    >

                      <div className="expense-item-details">
                        <strong>
                          {expense.expense_name}
                        </strong>

                        <span>{expense.category}</span>

                        <span>
                          {expense.expense_date
                            ? String(expense.expense_date).slice(0, 10)
                            : 'Date not specified'}
                        </span>
                      </div>

                      <div className="expense-item-actions">

                        <strong>
                          ₹{Number(expense.amount).toLocaleString('en-IN')}
                        </strong>

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteExpense(expense.id)
                          }
                        >
                          Delete
                        </button>

                      </div>

                    </div>
                  ))
                )}

              </div>
            </>
          )}

        </div>
      )}

    </div>
  );
}

export default BudgetPlanner;
