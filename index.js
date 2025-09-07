const express = require('express')
const app = express()
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const {v4: uuidv4} = require('uuid');
const { count } = require('console')
require('dotenv').config()

app.use(cors())
app.use(express.static('public'))
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

app.post('/api/users', (req, res) => {
  const username = req.body.username;
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }
  const userId = uuidv4();
  const user = {  username,_id: userId,count:0,log:[]};
  const usersFile = path.join(__dirname, 'userdetails.json');
  let users = [];
  if (fs.existsSync(usersFile)) {
    try {
      users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch (e) {
      users = [];
    }
  }
  users.push(user);
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  res.status(201).json({ username: user.username, _id: user._id } );
});

app.get('/api/users', (req, res) => {
  const usersFile = path.join(__dirname, 'userdetails.json');
  let users = [];
  if (fs.existsSync(usersFile)) {
    try {
      users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch (e) {
      users = [];
    }
  }
  res.json(users.map(({username,_id})=>({username,_id})));
});
app.post('/api/users/:_id/exercises', (req, res) => {
  const userId = req.params._id;
  const { description, duration, date } = req.body;

  const usersFile = path.join(__dirname, 'userdetails.json');
  let users = [];
  if (fs.existsSync(usersFile)) {
    try {
      users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch (e) {
      users = [];
    }
  }

  const user = users.find(u => u._id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const exercise = {
    description,
    duration: parseInt(duration, 10),
    date: date ? new Date(date) : new Date()
  };
  user.log.push(exercise);
  user.count++;

  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  res.status(201).json({ username: user.username, _id: user._id, ...exercise });
});
app.get('/api/users/:_id/logs', (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;
  const usersFile = path.join(__dirname, 'userdetails.json');
  let users = [];
  if (fs.existsSync(usersFile)) {
    try {
      users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch (e) {
      users = [];
    }
  }

  const user = users.find(u => u._id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  let logs = user.log.map(log => ({
    description: log.description,
    duration: log.duration,
    date: new Date(log.date).toDateString()
  }));

  if (from) {
    const fromDate = new Date(from);
    logs = logs.filter(log => new Date(log.date) >= fromDate);
  }

  if (to) {
    const toDate = new Date(to);
    logs = logs.filter(log => new Date(log.date) <= toDate);
  }

  let limitedLogs = logs;
  let limitNum = undefined;
  if (limit) {
    limitNum = parseInt(limit, 10);
    limitedLogs = logs.slice(0, limitNum);
  }

  res.json({
    _id: user._id,
    username: user.username,
    count: user.count,
    log: limitedLogs,
    ...(limit ? { limit: limitNum } : {})
  });
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
