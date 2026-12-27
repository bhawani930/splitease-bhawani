import { useState, useEffect } from 'react';
import './App.css';

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
  'http://localhost:5000/api';

function App() {
  const [members, setMembers] = useState([]); // Array of { _id, name }
  const [newMember, setNewMember] = useState('');
  const [memberError, setMemberError] = useState('');

  const [expenses, setExpenses] = useState([]); // Array of { _id, description, amount, paidBy }
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [expenseError, setExpenseError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Page load hote hi MongoDB se data laao
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [peopleRes, expRes] = await Promise.all([
          fetch(`${API_BASE}/people`),
          fetch(`${API_BASE}/expenses`),
        ]);
        const peopleData = await peopleRes.json();
        const expData = await expRes.json();

        setMembers(Array.isArray(peopleData) ? peopleData : []);
        setExpenses(Array.isArray(expData) ? expData : []);

        if (Array.isArray(peopleData) && peopleData.length > 0) {
          setPaidBy(peopleData[0].name);
        }
      } catch (err) {
        console.error('Error loading data:', err);
        setMemberError('Backend server se connect nahi ho paya. Check karo server chal raha hai ya nahi.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Add Member (POST /api/people)
  const handleAddMember = async (e) => {
    e.preventDefault();
    const trimmed = newMember.trim();
    if (!trimmed) return;
    if (members.length >= 6) {
      setMemberError('Maximum 6 members allowed in a group.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/people`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMemberError(data.error || 'Could not add member.');
        return;
      }

      const updated = [...members, data];
      setMembers(updated);
      if (!paidBy) setPaidBy(data.name);
      setNewMember('');
      setMemberError('');
    } catch (err) {
      setMemberError('Server error while adding member.');
    }
  };

  // Remove Member (DELETE /api/people/:id)
  const handleRemoveMember = async (member) => {
    if (members.length <= 2) {
      setMemberError('Minimum 2 members required to split expenses.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/people/${member._id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        setMemberError(data.error || 'Could not remove member.');
        return;
      }

      const updatedMembers = members.filter((m) => m._id !== member._id);
      setMembers(updatedMembers);
      // Backend ne is person ke expenses bhi delete kar diye hain
      setExpenses(expenses.filter((exp) => exp.paidBy !== member.name));
      if (paidBy === member.name) {
        setPaidBy(updatedMembers[0]?.name || '');
      }
      setMemberError('');
    } catch (err) {
      setMemberError('Server error while removing member.');
    }
  };

  // Add or Edit Expense (POST /api/expenses or PUT /api/expenses/:id)
  const handleAddOrUpdateExpense = async (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!description.trim() || isNaN(numAmount) || numAmount <= 0 || !paidBy) {
      setExpenseError('Please fill description, valid amount, and select a member.');
      return;
    }

    try {
      if (editingId) {
        const res = await fetch(`${API_BASE}/expenses/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            description: description.trim(),
            amount: numAmount,
            paidBy,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setExpenseError(data.error || 'Could not update expense.');
          return;
        }
        setExpenses(expenses.map((exp) => (exp._id === editingId ? data : exp)));
        setEditingId(null);
      } else {
        const res = await fetch(`${API_BASE}/expenses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            description: description.trim(),
            amount: numAmount,
            paidBy,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setExpenseError(data.error || 'Could not add expense.');
          return;
        }
        setExpenses([data, ...expenses]);
      }

      setDescription('');
      setAmount('');
      setExpenseError('');
    } catch (err) {
      setExpenseError('Server error while saving expense.');
    }
  };

  // Start Editing an Expense
  const handleEditExpense = (exp) => {
    setEditingId(exp._id);
    setDescription(exp.description);
    setAmount(exp.amount.toString());
    setPaidBy(exp.paidBy);
    setExpenseError('');
  };

  // Delete Expense (DELETE /api/expenses/:id)
  const handleDeleteExpense = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/expenses/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) return;
      setExpenses(expenses.filter((exp) => exp._id !== id));
      if (editingId === id) {
        setEditingId(null);
        setDescription('');
        setAmount('');
      }
    } catch (err) {
      setExpenseError('Server error while deleting expense.');
    }
  };

  // Quick OTT Preset Fill
  const fillPreset = (title, price) => {
    setDescription(title);
    setAmount(price.toString());
  };

  // Calculations
  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const equalShare = members.length > 0 ? totalSpent / members.length : 0;

  if (loading) {
    return (
      <div className="container">
        <div className="header">
          <h1>🎬 SplitEasy</h1>
          <p>Loading data from MongoDB...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🎬 SplitEasy</h1>
        <p>Shared OTT Subscriptions & Streaming Expense Splitter</p>
        <span className="badge">Theme: OTT Subscriptions</span>
      </div>

      {/* 1. Group Setup */}
      <div className="card">
        <h2>1. Subscription Group ({members.length}/6 Friends)</h2>
        <form className="row" onSubmit={handleAddMember}>
          <input
            type="text"
            placeholder="Enter friend's name (e.g. Neha)"
            value={newMember}
            onChange={(e) => setNewMember(e.target.value)}
          />
          <button type="submit">+ Add Friend</button>
        </form>
        {memberError && <p className="error">{memberError}</p>}

        <div className="members-list">
          {members.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              No members yet. Add at least 2 friends!
            </p>
          ) : (
            members.map((member) => (
              <div key={member._id} className="member-chip">
                {member.name}
                <span onClick={() => handleRemoveMember(member)} title="Remove">
                  ×
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Expense Form */}
      <div className="card">
        <h2>
          {editingId ? '2. Edit OTT Subscription' : '2. Add OTT Subscription / Renewal'}
        </h2>
        <div className="presets">
          <button
            type="button"
            className="preset-btn"
            onClick={() => fillPreset('Netflix 4K Plan', 649)}
          >
            + Netflix (₹649)
          </button>
          <button
            type="button"
            className="preset-btn"
            onClick={() => fillPreset('Amazon Prime Annual', 1499)}
          >
            + Prime Video (₹1499)
          </button>
          <button
            type="button"
            className="preset-btn"
            onClick={() => fillPreset('JioHotstar Premium', 299)}
          >
            + JioHotstar (₹299)
          </button>
          <button
            type="button"
            className="preset-btn"
            onClick={() => fillPreset('Spotify Duo', 149)}
          >
            + Spotify (₹149)
          </button>
        </div>

        <form className="row" onSubmit={handleAddOrUpdateExpense}>
          <input
            type="text"
            placeholder="Subscription name (e.g. SonyLIV)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
          <input
            type="number"
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min="1"
            step="any"
            required
          />
          <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)} required>
            {members.length === 0 ? (
              <option value="">Add a friend first</option>
            ) : (
              members.map((member) => (
                <option key={member._id} value={member.name}>
                  Paid by {member.name}
                </option>
              ))
            )}
          </select>
          <button type="submit">{editingId ? 'Update Expense' : 'Add Expense'}</button>
          {editingId && (
            <button
              type="button"
              className="preset-btn"
              onClick={() => {
                setEditingId(null);
                setDescription('');
                setAmount('');
              }}
            >
              Cancel
            </button>
          )}
        </form>
        {expenseError && <p className="error">{expenseError}</p>}
      </div>

      {/* 3. Totals Summary */}
      <div className="summary-grid">
        <div className="stat-box">
          <span>Total OTT Spent</span>
          <h3>₹{totalSpent.toFixed(2)}</h3>
        </div>
        <div className="stat-box">
          <span>Equal Share Per Person</span>
          <h3>₹{equalShare.toFixed(2)}</h3>
        </div>
      </div>

      {/* 4. Balance View */}
      <div className="card">
        <h2>3. Who Owes Whom (Balance View)</h2>
        {members.map((member) => {
          const paid = expenses
            .filter((e) => e.paidBy === member.name)
            .reduce((sum, e) => sum + e.amount, 0);
          const balance = paid - equalShare;

          return (
            <div key={member._id} className="balance-row">
              <div>
                <strong>{member.name}</strong>
                <small style={{ display: 'block', color: '#94a3b8' }}>
                  Paid: ₹{paid.toFixed(2)}
                </small>
              </div>
              <div>
                {balance > 0.01 ? (
                  <span className="owed">
                    Owed ₹{balance.toFixed(2)} (Lene hain)
                  </span>
                ) : balance < -0.01 ? (
                  <span className="owes">
                    Owes ₹{Math.abs(balance).toFixed(2)} (Dene hain)
                  </span>
                ) : (
                  <span className="settled">Settled (₹0.00)</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 5. Expense List */}
      <div className="card">
        <h2>4. Active Subscriptions & Expenses ({expenses.length})</h2>
        {expenses.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
            No expenses added yet. Add a subscription above!
          </p>
        ) : (
          expenses.map((exp) => (
            <div key={exp._id} className="list-item">
              <div className="item-info">
                <strong>{exp.description}</strong>
                <small>Paid by {exp.paidBy}</small>
              </div>
              <div className="item-right">
                <span className="amount">₹{exp.amount.toFixed(2)}</span>
                <button
                  className="preset-btn"
                  onClick={() => handleEditExpense(exp)}
                >
                  Edit
                </button>
                <button
                  className="delete-btn"
                  onClick={() => handleDeleteExpense(exp._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;
