import { useState } from 'react';
import './App.css';

function App() {
  // Default 3 members taaki app khulte hi clean dikhe (user add/remove kar sakta hai)
  const [members, setMembers] = useState(['Aman', 'Riya', 'Karan']);
  const [newMember, setNewMember] = useState('');
  const [memberError, setMemberError] = useState('');

  // Sample OTT expenses
  const [expenses, setExpenses] = useState([
    { id: 1, description: 'Netflix 4K Ultra HD', amount: 649, paidBy: 'Aman' },
    { id: 2, description: 'Spotify Duo Plan', amount: 149, paidBy: 'Riya' },
  ]);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('Aman');

  // Add Member (2 to 6 people limit)
  const handleAddMember = (e) => {
    e.preventDefault();
    const trimmed = newMember.trim();
    if (!trimmed) return;
    if (members.length >= 6) {
      setMemberError('Maximum 6 members allowed in a group.');
      return;
    }
    if (members.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      setMemberError('Member already exists.');
      return;
    }
    const updated = [...members, trimmed];
    setMembers(updated);
    if (!paidBy) setPaidBy(trimmed);
    setNewMember('');
    setMemberError('');
  };

  // Remove Member (minimum 2 required)
  const handleRemoveMember = (name) => {
    if (members.length <= 2) {
      setMemberError('Minimum 2 members required to split expenses.');
      return;
    }
    const updated = members.filter((m) => m !== name);
    setMembers(updated);
    if (paidBy === name) setPaidBy(updated[0]);
    setMemberError('');
  };

  // Add Expense
  const handleAddExpense = (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!description.trim() || isNaN(numAmount) || numAmount <= 0 || !paidBy) {
      return;
    }
    const newItem = {
      id: Date.now(),
      description: description.trim(),
      amount: numAmount,
      paidBy,
    };
    setExpenses([newItem, ...expenses]);
    setDescription('');
    setAmount('');
  };

  // Delete Expense
  const handleDeleteExpense = (id) => {
    setExpenses(expenses.filter((exp) => exp.id !== id));
  };

  // Quick OTT Preset Fill
  const fillPreset = (title, price) => {
    setDescription(title);
    setAmount(price.toString());
  };

  // Calculations
  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const equalShare = members.length > 0 ? totalSpent / members.length : 0;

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
          {members.map((member) => (
            <div key={member} className="member-chip">
              {member}
              <span onClick={() => handleRemoveMember(member)} title="Remove">
                ×
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Expense Form */}
      <div className="card">
        <h2>2. Add OTT Subscription / Renewal</h2>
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

        <form className="row" onSubmit={handleAddExpense}>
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
          <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {members.map((member) => (
              <option key={member} value={member}>
                Paid by {member}
              </option>
            ))}
          </select>
          <button type="submit">Add Expense</button>
        </form>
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
            .filter((e) => e.paidBy === member)
            .reduce((sum, e) => sum + e.amount, 0);
          const balance = paid - equalShare;

          return (
            <div key={member} className="balance-row">
              <div>
                <strong>{member}</strong>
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
            <div key={exp.id} className="list-item">
              <div className="item-info">
                <strong>{exp.description}</strong>
                <small>Paid by {exp.paidBy}</small>
              </div>
              <div className="item-right">
                <span className="amount">₹{exp.amount.toFixed(2)}</span>
                <button
                  className="delete-btn"
                  onClick={() => handleDeleteExpense(exp.id)}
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
