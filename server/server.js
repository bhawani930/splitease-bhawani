const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Person = require('./models/Person');
const Expense = require('./models/Expense');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully'))
  .catch((err) => console.error('MongoDB Connection Error:', err));

// 1. GET all people
app.get('/api/people', async (req, res) => {
  try {
    const people = await Person.find().sort({ createdAt: 1 });
    res.status(200).json(people);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 2. POST add a person (reject duplicates)
app.post('/api/people', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }
    const trimmedName = name.trim();
    const existing = await Person.findOne({ name: { $regex: new RegExp(`^${trimmedName}$`, 'i') } });
    if (existing) {
      return res.status(400).json({ error: 'Person already exists' });
    }
    const person = new Person({ name: trimmedName });
    await person.save();
    res.status(201).json(person);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 3. DELETE a person and their expenses
app.delete('/api/people/:id', async (req, res) => {
  try {
    const person = await Person.findByIdAndDelete(req.params.id);
    if (!person) {
      return res.status(404).json({ error: 'Person not found' });
    }
    await Expense.deleteMany({ paidBy: person.name });
    res.status(200).json({ message: 'Person and their expenses deleted' });
  } catch (err) {
    res.status(404).json({ error: 'Invalid person ID' });
  }
});

// 4. GET all expenses (newest first)
app.get('/api/expenses', async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1, createdAt: -1 });
    res.status(200).json(expenses);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 5. POST add an expense
app.post('/api/expenses', async (req, res) => {
  try {
    const { description, amount, paidBy } = req.body;
    if (!description || !description.trim()) {
      return res.status(400).json({ error: 'Description is required' });
    }
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }
    if (!paidBy || !paidBy.trim()) {
      return res.status(400).json({ error: 'paidBy is required' });
    }
    const personExists = await Person.findOne({ name: paidBy.trim() });
    if (!personExists) {
      return res.status(400).json({ error: 'Unknown person' });
    }
    const expense = new Expense({
      description: description.trim(),
      amount: Number(amount),
      paidBy: paidBy.trim()
    });
    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. PUT edit an expense
app.put('/api/expenses/:id', async (req, res) => {
  try {
    const { description, amount, paidBy } = req.body;
    if (description !== undefined && !description.trim()) {
      return res.status(400).json({ error: 'Description cannot be empty' });
    }
    if (amount !== undefined && Number(amount) <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }
    if (paidBy !== undefined) {
      const personExists = await Person.findOne({ name: paidBy.trim() });
      if (!personExists) {
        return res.status(400).json({ error: 'Unknown person' });
      }
    }
    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      {
        ...(description !== undefined && { description: description.trim() }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(paidBy !== undefined && { paidBy: paidBy.trim() })
      },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.status(200).json(updated);
  } catch (err) {
    res.status(404).json({ error: 'Invalid expense ID' });
  }
});

// 7. DELETE an expense
app.delete('/api/expenses/:id', async (req, res) => {
  try {
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.status(200).json({ message: 'Expense deleted' });
  } catch (err) {
    res.status(404).json({ error: 'Invalid expense ID' });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
