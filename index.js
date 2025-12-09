const express = require('express')
const app = express()
const cors = require('cors')
const mongoose = require('mongoose')
const bodyParser = require('body-parser')
require('dotenv').config()

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/exercise-tracker', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})

const userSchema = new mongoose.Schema({
  username: { type: String, required: true }
})

const exerciseSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  description: { type: String, required: true },
  duration: { type: Number, required: true },
  date: { type: Date, default: Date.now }
})

const User = mongoose.model('User', userSchema)
const Exercise = mongoose.model('Exercise', exerciseSchema)

app.use(cors())
app.use(bodyParser.urlencoded({ extended: false }))
app.use(bodyParser.json())
app.use(express.static('public'))

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
})

app.post('/api/users', async (req, res) => {
  try {
    const username = req.body.username
    const newUser = new User({ username })
    const savedUser = await newUser.save()
    res.json({
      username: savedUser.username,
      _id: savedUser._id
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}).select('username _id')
    res.json(users)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/users/:_id/exercises', async (req, res) => {
  try {
    const userId = req.params._id
    const { description, duration, date } = req.body
    
    const user = await User.findById(userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    
    const exerciseDate = date ? new Date(date) : new Date()
    
    const newExercise = new Exercise({
      userId: userId,
      description: description,
      duration: parseInt(duration),
      date: exerciseDate
    })
    
    const savedExercise = await newExercise.save()
    
    res.json({
      username: user.username,
      description: savedExercise.description,
      duration: savedExercise.duration,
      date: savedExercise.date.toDateString(),
      _id: user._id
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/users/:_id/logs', async (req, res) => {
  try {
    const userId = req.params._id
    const { from, to, limit } = req.query
    
    const user = await User.findById(userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    
    let filter = { userId: userId }
    
    if (from || to) {
      filter.date = {}
      if (from) {
        filter.date.$gte = new Date(from)
      }
      if (to) {
        filter.date.$lte = new Date(to)
      }
    }
    
    let query = Exercise.find(filter).select('description duration date -_id')
    
    if (limit) {
      query = query.limit(parseInt(limit))
    }
    
    const exercises = await query.exec()
    
    const log = exercises.map(exercise => ({
      description: exercise.description,
      duration: exercise.duration,
      date: exercise.date.toDateString()
    }))
    
    res.json({
      username: user.username,
      count: exercises.length,
      _id: user._id,
      log: log
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
