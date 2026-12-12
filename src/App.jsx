
import { useEffect, useState } from 'react'
import './App.css'

function getToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getWeekStart(date, firstDayOfWeek = 'monday') {
  const day = date.getDay()

  const offset = firstDayOfWeek === 'sunday'
    ? day
    : (day + 6) % 7

  const weekStart = new Date(date)
  weekStart.setDate(date.getDate() - offset)

  return weekStart
}

function App() {
  const [tasks, setTasks] = useState([])
  const [defaultTasks, setDefaultTasks] = useState([])
  const [newTask, setNewTask] = useState('')
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [editedTaskTitle, setEditedTaskTitle] = useState('')
  const [newDefaultTask, setNewDefaultTask] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [draggedTaskId, setDraggedTaskId] = useState(null)
  const [dragOverTaskId, setDragOverTaskId] = useState(null)

  const [activePage, setActivePage] = useState('dashboard')

  // Settings state
  const [firstDayOfWeek, setFirstDayOfWeek] = useState(() => {
    return localStorage.getItem('firstDayOfWeek') || 'monday'
  })

  const [workspaceName, setWorkspaceName] = useState(() => {
    return localStorage.getItem('workspaceName') || 'My Productivity Dashboard'
  })

  // Calendar state
  const [calendarView, setCalendarView] = useState(() => {
    return localStorage.getItem('defaultCalendarView') || 'month'
  })
  const [selectedDate, setSelectedDate] = useState(getToday())
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [calendarData, setCalendarData] = useState([])
  const [calendarLoading, setCalendarLoading] = useState(false)

  // History state
  const [historyData, setHistoryData] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)

  // Reading tracker state
  const [readingTracker, setReadingTracker] = useState(null)
  const [readingLoading, setReadingLoading] = useState(true)
  const [readingBookTitle, setReadingBookTitle] = useState('')
  const [readingTotalChapters, setReadingTotalChapters] = useState('')
  const [readingSaving, setReadingSaving] = useState(false)
  const [pastBookTitle, setPastBookTitle] = useState('')
  const [pastBookChapters, setPastBookChapters] = useState('')
  const [pastBookDate, setPastBookDate] = useState(getToday())
  const [pastBookSaving, setPastBookSaving] = useState(false)
  

  const [selectedDayTasks, setSelectedDayTasks] = useState([])
  const [selectedDayLoading, setSelectedDayLoading] = useState(false)
  const [newCalendarTask, setNewCalendarTask] = useState('')

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
    { id: 'calendar', label: 'Calendar', icon: '▦' },
    { id: 'tasks', label: 'Tasks', icon: '☷' },
    { id: 'reading', label: 'Reading', icon: '▤' },
    { id: 'history', label: 'History', icon: '◷' },
    { id: 'settings', label: 'Settings', icon: '⚙' },
  ]

  const pageTitles = {
    dashboard: 'My Productivity Dashboard',
    calendar: 'Calendar',
    tasks: 'Tasks',
    history: 'History',
    reading: 'Reading Tracker',
    settings: 'Settings',
  }

  const today = getToday()

  // Fetch today's checklist and recurring task templates
  async function fetchTasks() {
    try {
      setError('')

      const [dailyResponse, defaultResponse] = await Promise.all([
        fetch(`/api/daily-tasks?date=${today}`),
        fetch('/api/default-tasks'),
      ])

      if (!dailyResponse.ok || !defaultResponse.ok) {
        throw new Error('Failed to retrieve tasks')
      }

      const dailyData = await dailyResponse.json()
      const defaultData = await defaultResponse.json()

      setTasks(dailyData)
      setDefaultTasks(defaultData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch task summaries for the displayed calendar period
  async function fetchCalendarData() {
    try {
      setCalendarLoading(true)

      let start
      let end

      if (calendarView === 'month') {
        const year = calendarMonth.getFullYear()
        const month = calendarMonth.getMonth()

        start = formatDate(new Date(year, month, 1))
        end = formatDate(new Date(year, month + 1, 0))
      } else {
        const selected = new Date(`${selectedDate}T12:00:00`)
        const weekStart = getWeekStart(selected, firstDayOfWeek)
        const weekEnd = new Date(weekStart)

        weekEnd.setDate(weekEnd.getDate() + 6)

        start = formatDate(weekStart)
        end = formatDate(weekEnd)
      }

      const response = await fetch(
        `/api/daily-tasks/calendar?start=${start}&end=${end}`
      )

      if (!response.ok) {
        throw new Error('Failed to retrieve calendar data')
      }

      const data = await response.json()
      setCalendarData(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setCalendarLoading(false)
    }
  }

  // Fetch productivity history for the last 30 days
  async function fetchHistoryData() {
    try {
      setHistoryLoading(true)
      setError('')

      const endDate = new Date()
      endDate.setHours(12, 0, 0, 0)

      const startDate = new Date(endDate)
      startDate.setDate(startDate.getDate() - 29)

      const start = formatDate(startDate)
      const end = formatDate(endDate)

      const response = await fetch(
        `/api/daily-tasks/calendar?start=${start}&end=${end}`
      )

      if (!response.ok) {
        throw new Error('Failed to retrieve productivity history')
      }

      const data = await response.json()
      setHistoryData(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setHistoryLoading(false)
    }
  }

  // Fetch current reading tracker
  async function fetchReadingTracker() {
    try {
      setReadingLoading(true)

      const response = await fetch('/api/reading-tracker')

      if (!response.ok) {
        throw new Error('Failed to retrieve reading tracker')
      }

      const data = await response.json()
      setReadingTracker(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setReadingLoading(false)
    }
  }

  // Fetch the actual checklist for the selected calendar date
  async function fetchSelectedDayTasks() {
    try {
      setSelectedDayLoading(true)
      setError('')

      const response = await fetch(
        `/api/daily-tasks?date=${selectedDate}`
      )

      if (!response.ok) {
        throw new Error('Failed to retrieve selected day tasks')
      }

      const data = await response.json()
      setSelectedDayTasks(data)

      // Refresh calendar progress after loading the checklist
      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSelectedDayLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
    fetchReadingTracker()
  }, [])

  useEffect(() => {
    if (activePage === 'calendar') {
      fetchCalendarData()
    }
  }, [activePage, calendarView, calendarMonth, selectedDate, firstDayOfWeek])

  useEffect(() => {
    if (activePage === 'history') {
      fetchHistoryData()
    }
  }, [activePage])

  useEffect(() => {
    if (activePage === 'calendar') {
      fetchSelectedDayTasks()
    }
  }, [activePage, selectedDate])

  // Save calendar view preference
  useEffect(() => {
    localStorage.setItem('defaultCalendarView', calendarView)
  }, [calendarView])

  // Save first day of week preference
  useEffect(() => {
    localStorage.setItem('firstDayOfWeek', firstDayOfWeek)
  }, [firstDayOfWeek])

  // Save workspace name
  useEffect(() => {
    localStorage.setItem('workspaceName', workspaceName)
  }, [workspaceName])

  // Add a task to today's checklist
  async function addTask(event) {
    event.preventDefault()

    if (!newTask.trim()) return

    try {
      setError('')

      const response = await fetch('/api/daily-tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newTask,
          date: today,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to add daily task')
      }

      const task = await response.json()

      setTasks((currentTasks) => [...currentTasks, task])
      setNewTask('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Start editing a task
  function startEditingTask(task) {
    setEditingTaskId(task.id)
    setEditedTaskTitle(task.title)
  }

  // Save an edited task
  async function saveEditedTask(id) {
    if (!editedTaskTitle.trim()) {
      setError('Task title cannot be empty')
      return
    }

    try {
      setError('')

      const response = await fetch(`/api/daily-tasks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: editedTaskTitle,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to edit task')
      }

      const updatedTask = await response.json()

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )

      setSelectedDayTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )

      setEditingTaskId(null)
      setEditedTaskTitle('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Toggle task completion
  async function toggleTask(id, completed) {
    try {
      setError('')

      const response = await fetch(`/api/daily-tasks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed }),
      })

      if (!response.ok) {
        throw new Error('Failed to update task')
      }

      const updatedTask = await response.json()

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )

      setSelectedDayTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )
    } catch (err) {
      setError(err.message)
    }
  }

  // Delete a task from today's checklist
  async function deleteTask(id) {
    try {
      setError('')

      const response = await fetch(`/api/daily-tasks/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete task')
      }

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== id)
      )
      setSelectedDayTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== id)
      )
    } catch (err) {
      setError(err.message)
    }
  }

  // Add a recurring default task
  async function addDefaultTask(event) {
    event.preventDefault()

    if (!newDefaultTask.trim()) return

    try {
      setError('')

      // 1. Save the recurring task
      const response = await fetch('/api/default-tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newDefaultTask }),
      })

      if (!response.ok) {
        throw new Error('Failed to add recurring task')
      }

      const task = await response.json()

      // 2. Update the recurring tasks list
      setDefaultTasks((currentTasks) => [...currentTasks, task])

      // 3. Fetch today's checklist.
      // The backend will add any missing recurring tasks.
      const dailyResponse = await fetch(
        `/api/daily-tasks?date=${getToday()}`
      )

      if (!dailyResponse.ok) {
        throw new Error('Failed to synchronize today\'s checklist')
      }

      const dailyData = await dailyResponse.json()
      setTasks(dailyData)

      setNewDefaultTask('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Deactivate a recurring default task
  async function deleteDefaultTask(id) {
    try {
      setError('')

      const response = await fetch(`/api/default-tasks/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to remove recurring task')
      }

      setDefaultTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== id)
      )
    } catch (err) {
      setError(err.message)
    }
  }

  async function addReadingBook(event) {
    event.preventDefault()

    if (!readingBookTitle.trim() || !readingTotalChapters) return

    const chapters = Number(readingTotalChapters)

    if (!Number.isInteger(chapters) || chapters < 1) {
      setError('Enter a valid positive whole number of chapters')
      return
    }

    try {
      setReadingSaving(true)
      setError('')

      const response = await fetch('/api/reading-tracker', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          bookTitle: readingBookTitle,
          totalChapters: chapters
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to save book')
      }

      const data = await response.json()

      setReadingTracker(data)
      setReadingBookTitle('')
      setReadingTotalChapters('')

      // Refresh the checklist to include the new reading task.
      await fetchTasks()
    } catch (err) {
      setError(err.message)
    } finally {
      setReadingSaving(false)
    }
  }

    // Add a previously read book to finished-book history
    async function addPastBook(event) {
      event.preventDefault()

      if (!pastBookTitle.trim() || !pastBookChapters) return

      const chapters = Number(pastBookChapters)

      if (!Number.isInteger(chapters) || chapters < 1) {
        setError('Enter a valid positive whole number of chapters')
        return
      }

      try {
        setPastBookSaving(true)
        setError('')

        const response = await fetch('/api/reading-tracker/history', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            bookTitle: pastBookTitle,
            totalChapters: chapters,
            completedDate: pastBookDate,
          }),
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || 'Failed to add past book')
        }

        const book = await response.json()

        setReadingTracker((current) => ({
          ...current,
          finished_books: [
            ...(current?.finished_books || []),
            book,
          ].sort((a, b) => {
            const dateA = a.completed_at.slice(0, 10)
            const dateB = b.completed_at.slice(0, 10)

            if (dateA !== dateB) {
              return dateB.localeCompare(dateA)
            }

            return b.id - a.id
          }),
        }))

        setPastBookTitle('')
        setPastBookChapters('')
        setPastBookDate(getToday())
      } catch (err) {
        setError(err.message)
      } finally {
        setPastBookSaving(false)
      }
    }

  async function reorderTasks(draggedId, targetId, date, currentTasks) {
    if (!draggedId || !targetId || draggedId === targetId) {
      return
    }

    const reorderedTasks = [...currentTasks]

    const draggedIndex = reorderedTasks.findIndex(
      (task) => task.id === draggedId
    )

    const targetIndex = reorderedTasks.findIndex(
      (task) => task.id === targetId
    )

    if (draggedIndex === -1 || targetIndex === -1) {
      return
    }

    const [draggedTask] = reorderedTasks.splice(draggedIndex, 1)
    reorderedTasks.splice(targetIndex, 0, draggedTask)

    // Update the appropriate list immediately
    if (date === today) {
      setTasks(reorderedTasks)
    }

    setSelectedDayTasks((currentTasks) =>
      date === selectedDate ? reorderedTasks : currentTasks
    )

    try {
      const response = await fetch('/api/daily-tasks/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          date,
          taskIds: reorderedTasks.map((task) => task.id),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save task order')
      }

      const updatedTasks = await response.json()

      // Synchronize the dashboard if today's order changed
      if (date === today) {
        setTasks(updatedTasks)
      }

      // Synchronize the calendar if its selected date changed
      if (date === selectedDate) {
        setSelectedDayTasks(updatedTasks)
      }
    } catch (error) {
      console.error('Error reordering tasks:', error)
      setError('Could not save task order. Please try again.')

      // Restore the correct list from the backend
      if (date === today) {
        fetchTasks()
      }

      if (date === selectedDate) {
        fetchSelectedDayTasks()
      }
    }
  }

  // Add a task to the selected calendar date
  async function addCalendarTask(event) {
    event.preventDefault()

    if (!newCalendarTask.trim()) return

    try {
      setError('')

      const response = await fetch('/api/daily-tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newCalendarTask,
          date: selectedDate,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to add calendar task')
      }

      const task = await response.json()

      setSelectedDayTasks((currentTasks) => [...currentTasks, task])

      if (selectedDate === today) {
        setTasks((currentTasks) => [...currentTasks, task])
      }
      setNewCalendarTask('')

      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    }
  }

  // Start editing a calendar task
  function startEditingCalendarTask(task) {
    setEditingTaskId(task.id)
    setEditedTaskTitle(task.title)
  }

  // Save an edited calendar task
  async function saveEditedCalendarTask(id) {
    if (!editedTaskTitle.trim()) {
      setError('Task title cannot be empty')
      return
    }

    try {
      setError('')

      const response = await fetch(`/api/daily-tasks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: editedTaskTitle,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to edit calendar task')
      }

      const updatedTask = await response.json()

      setSelectedDayTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )

      if (selectedDate === today) {
        setTasks((currentTasks) =>
          currentTasks.map((task) =>
            task.id === id ? updatedTask : task
          )
        )
      }

      setEditingTaskId(null)
      setEditedTaskTitle('')

      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    }
  }

  // Toggle completion for a selected-day task
  async function toggleCalendarTask(id, completed) {
    try {
      setError('')

      const response = await fetch(`/api/daily-tasks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed }),
      })

      if (!response.ok) {
        throw new Error('Failed to update calendar task')
      }

      const updatedTask = await response.json()

      setSelectedDayTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )

      if (selectedDate === today) {
        setTasks((currentTasks) =>
          currentTasks.map((task) =>
            task.id === id ? updatedTask : task
          )
        )
      }

      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    }
  }

  // Delete a task from the selected calendar date
  async function deleteCalendarTask(id) {
    try {
      setError('')

      const response = await fetch(`/api/daily-tasks/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete calendar task')
      }

      setSelectedDayTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== id)
      )

      if (selectedDate === today) {
        setTasks((currentTasks) =>
          currentTasks.filter((task) => task.id !== id)
        )
      }

      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    }
  }

  // Navigate to the previous or next month/week
  function navigateCalendar(direction) {
    if (calendarView === 'month') {
      setCalendarMonth((current) => {
        return new Date(
          current.getFullYear(),
          current.getMonth() + direction,
          1
        )
      })
    } else {
      const currentDate = new Date(`${selectedDate}T12:00:00`)
      currentDate.setDate(currentDate.getDate() + direction * 7)

      setSelectedDate(formatDate(currentDate))
      setCalendarMonth(
        new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
      )
    }
  }

  // Return to today's date
  function goToToday() {
    const today = getToday()

    setSelectedDate(today)

    const date = new Date(`${today}T12:00:00`)
    setCalendarMonth(
      new Date(date.getFullYear(), date.getMonth(), 1)
    )
  }

  // Select a calendar date
  function selectCalendarDate(date) {
    setSelectedDate(formatDate(date))
    setCalendarMonth(
      new Date(date.getFullYear(), date.getMonth(), 1)
    )
  }

  // Calendar date calculations
  const monthStart = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth(),
    1
  )

  const monthEnd = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + 1,
    0
  )

  const startingDay = firstDayOfWeek === 'sunday'
    ? monthStart.getDay()
    : (monthStart.getDay() + 6) % 7

  const totalCalendarCells = Math.ceil(
    (startingDay + monthEnd.getDate()) / 7
  ) * 7

  const calendarDates = Array.from(
    { length: totalCalendarCells },
    (_, index) => {
      const day = index - startingDay + 1

      if (day < 1 || day > monthEnd.getDate()) {
        return null
      }

      return new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth(),
        day,
        12
      )
    }
  )

  // Weekly calendar dates
  const selectedWeekStart = getWeekStart(
    new Date(`${selectedDate}T12:00:00`),
    firstDayOfWeek
  )

  const weekDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(selectedWeekStart)
    date.setDate(date.getDate() + index)
    return date
  })

  // Map calendar summaries by date
  const calendarDataMap = Object.fromEntries(
    calendarData.map((item) => [item.task_date, item])
  )

  const completedTasks = tasks.filter((task) => task.completed).length
  const totalTasks = tasks.length

  // History statistics
  const historyTotalTasks = historyData.reduce(
    (total, day) => total + day.total_tasks,
    0
  )

  const historyCompletedTasks = historyData.reduce(
    (total, day) => total + day.completed_tasks,
    0
  )

  const historyCompletionRate = historyTotalTasks === 0
    ? 0
    : Math.round(
        (historyCompletedTasks / historyTotalTasks) * 100
      )

  const historyActiveDays = historyData.filter(
    (day) => day.total_tasks > 0
  ).length

  const completionPercentage = totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100)

  const formattedDate = new Date(`${today}T12:00:00`).toLocaleDateString(
    'en-US',
    {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }
  )

  return (
    <div className="app-shell">

      <aside className="sidebar">
        <div className="sidebar-brand">
          <img
            src="/kaizen-logo.svg"
            alt="Kaizen logo"
            className="brand-icon"
          />

          <div className="brand-text">
            <h2>kaizen</h2>
          </div>
        </div>

        <div className="sidebar-section-label">
          WORKSPACE
        </div>

        <nav className="sidebar-nav">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${
                activePage === item.id ? 'active' : ''
              }`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <p>PERSONAL PRODUCTIVITY</p>
          <span>Build your day, one task at a time.</span>
        </div>
      </aside>

      <div className="main-panel">
        <div className="dashboard">

      <header className="dashboard-header">
        <div>
          <p className="eyebrow">PERSONAL WORKSPACE</p>
          <h1>
            {activePage === 'dashboard'
              ? workspaceName
              : pageTitles[activePage]}
          </h1>
          <p className="date">{formattedDate}</p>
        </div>
      </header>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {activePage === 'dashboard' ? (
        <main className="dashboard-content">

        {/* Progress Overview */}
        <section className="progress-card">
          <div className="progress-header">
            <div>
              <p className="section-label">DAILY PROGRESS</p>
              <h2>{completionPercentage}% completed</h2>
              <p>
                {completedTasks} of {totalTasks} tasks completed
              </p>
            </div>

            <div className="progress-number">
              {completionPercentage}%
            </div>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </section>

        {/* Daily Checklist */}
        <section className="tasks-card">
          <div className="section-header">
            <div>
              <p className="section-label">YOUR DAY</p>
              <h2>Today's Checklist</h2>
            </div>

            <span className="task-count">
              {totalTasks} tasks
            </span>
          </div>

          <form className="task-form" onSubmit={addTask}>
            <input
              type="text"
              value={newTask}
              onChange={(event) => setNewTask(event.target.value)}
              placeholder="What needs to get done?"
            />

            <button type="submit">Add Task</button>
          </form>

          {loading ? (
            <p className="empty-message">Loading your tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="empty-message">
              No tasks yet. Add something to get started!
            </p>
          ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <div
                className={`task-item ${
                  draggedTaskId === task.id ? 'dragging' : ''
                } ${
                  dragOverTaskId === task.id ? 'drag-over' : ''
                }`}
                key={task.id}
                draggable={editingTaskId !== task.id}
                onDragStart={(event) => {
                  setDraggedTaskId(task.id)
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', String(task.id))
                }}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragOverTaskId(task.id)
                }}
                onDrop={(event) => {
                  event.preventDefault()

                  const draggedId = Number(
                    event.dataTransfer.getData('text/plain')
                  )

                  reorderTasks(draggedId, task.id, today, tasks)

                  setDraggedTaskId(null)
                  setDragOverTaskId(null)
                }}
                onDragEnd={() => {
                  setDraggedTaskId(null)
                  setDragOverTaskId(null)
                }}
              >
                <span className="drag-handle" aria-hidden="true">
                  ⠿
                </span>
                {editingTaskId === task.id ? (
                  <>
                    <input
                      type="text"
                      value={editedTaskTitle}
                      onChange={(event) =>
                        setEditedTaskTitle(event.target.value)
                      }
                      autoFocus
                    />

                    <div className="task-actions">
                      <button
                        onClick={() => saveEditedTask(task.id)}
                      >
                        Save
                      </button>

                      <button
                        onClick={() => {
                          setEditingTaskId(null)
                          setEditedTaskTitle('')
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <label className="task-label">
                      <input
                        type="checkbox"
                        checked={Boolean(task.completed)}
                        onChange={(event) =>
                          toggleTask(task.id, event.target.checked)
                        }
                      />

                      <span className={task.completed ? 'completed' : ''}>
                        {task.title}
                      </span>
                    </label>

                    <div className="task-actions">
                      <button
                        className="edit-button"
                        onClick={() => startEditingTask(task)}
                        aria-label={`Edit ${task.title}`}
                      >
                        Edit
                      </button>

                      <button
                        className="delete-button"
                        onClick={() => deleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                      >
                        ×
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          )}
        </section>

            </main>
      ) : activePage === 'calendar' ? (
        <main className="calendar-page">

          {/* Calendar controls */}
          <section className="calendar-card">

            <div className="calendar-toolbar">
              <div>
                <p className="section-label">PLAN YOUR TIME</p>
                <h2>
                  {calendarView === 'month'
                    ? calendarMonth.toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric',
                      })
                    : `Week of ${selectedWeekStart.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}`}
                </h2>
              </div>

              <div className="calendar-actions">
                <button
                  className="today-button"
                  onClick={goToToday}
                >
                  Today
                </button>

                <button
                  className="calendar-arrow"
                  onClick={() => navigateCalendar(-1)}
                  aria-label="Previous period"
                >
                  ‹
                </button>

                <button
                  className="calendar-arrow"
                  onClick={() => navigateCalendar(1)}
                  aria-label="Next period"
                >
                  ›
                </button>
              </div>
            </div>

            {/* Month / Week toggle */}
            <div className="calendar-view-toggle">
              <button
                className={calendarView === 'month' ? 'selected' : ''}
                onClick={() => setCalendarView('month')}
              >
                Month
              </button>

              <button
                className={calendarView === 'week' ? 'selected' : ''}
                onClick={() => setCalendarView('week')}
              >
                Week
              </button>
            </div>

            {calendarLoading ? (
              <p className="empty-message">Loading calendar...</p>
            ) : (
              <>
                
              <div className={`calendar-grid ${calendarView === 'week' ? 'week-view' : 'month-view'}`}>
                {(firstDayOfWeek === 'sunday'
                  ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
                  : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
                ).map(
                  (day) => (
                    <div className="calendar-weekday" key={day}>
                      {day}
                    </div>
                  )
                )}

                {(calendarView === 'month' ? calendarDates : weekDates).map(
                  (date, index) => {
                    if (!date) {
                      return (
                        <div
                          className="calendar-day empty"
                          key={`empty-${index}`}
                        />
                      )
                    }

                    const dateString = formatDate(date)
                    const summary = calendarDataMap[dateString]
                    const isSelected = dateString === selectedDate
                    const isToday = dateString === getToday()

                    return (
                      <button
                        className={`calendar-day ${
                          isSelected ? 'selected' : ''
                        } ${isToday ? 'today' : ''}`}
                        key={dateString}
                        onClick={() => selectCalendarDate(date)}
                      >
                        {calendarView === 'week' && (
                          <span className="calendar-week-day-name">
                            {date.toLocaleDateString('en-US', {
                              weekday: 'long',
                            })}
                          </span>
                        )}

                        <span className="calendar-day-number">
                          {date.getDate()}
                        </span>

                        {calendarView === 'week' ? (
                          <>
                            <span className="calendar-task-indicator">
                              {summary
                                ? `${summary.completed_tasks} / ${summary.total_tasks} completed`
                                : 'No tasks'}
                            </span>

                            {summary && (
                              <div className="calendar-mini-progress">
                                <div
                                  style={{
                                    width: `${
                                      summary.total_tasks === 0
                                        ? 0
                                        : (summary.completed_tasks /
                                            summary.total_tasks) * 100
                                    }%`,
                                  }}
                                />
                              </div>
                            )}
                          </>
                        ) : (
                          summary && (
                            <>
                              <span className="calendar-task-indicator">
                                {summary.completed_tasks}/{summary.total_tasks} done
                              </span>

                              <div className="calendar-mini-progress">
                                <div
                                  style={{
                                    width: `${
                                      summary.total_tasks === 0
                                        ? 0
                                        : (summary.completed_tasks /
                                            summary.total_tasks) * 100
                                    }%`,
                                  }}
                                />
                              </div>
                            </>
                          )
                        )}
                      </button>
                    )
                  }
                )}
              </div>

              </>
            )}
          </section>

          {/* Selected date tasks */}
          <section className="calendar-selected-card">

            <div className="section-header">
              <div>
                <p className="section-label">SELECTED DAY</p>
                <h2>
                  {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
                    'en-US',
                    {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    }
                  )}
                </h2>
              </div>

              <span className="task-count">
                {selectedDayTasks.filter((task) => task.completed).length}
                {' / '}
                {selectedDayTasks.length} completed
              </span>
            </div>

            {/* Progress bar */}
            <div className="calendar-selected-progress">
              <div
                style={{
                  width: `${
                    selectedDayTasks.length === 0
                      ? 0
                      : (selectedDayTasks.filter(
                          (task) => task.completed
                        ).length / selectedDayTasks.length) * 100
                  }%`,
                }}
              />
            </div>

            {/* Add task form */}
            <form className="task-form" onSubmit={addCalendarTask}>
              <input
                type="text"
                value={newCalendarTask}
                onChange={(event) => setNewCalendarTask(event.target.value)}
                placeholder="Add a task for this day..."
              />

              <button type="submit">Add Task</button>
            </form>

            {/* Task list */}
            {selectedDayLoading ? (
              <p className="empty-message">Loading tasks...</p>
            ) : selectedDayTasks.length === 0 ? (
              <p className="empty-message">
                No tasks for this day. Add something to get started!
              </p>
            ) : (
            <div className="task-list">
              {selectedDayTasks.map((task) => (
                <div className={`task-item ${
                    draggedTaskId === task.id ? 'dragging' : ''
                  } ${
                    dragOverTaskId === task.id ? 'drag-over' : ''
                  }`}
                  key={task.id}
                  draggable={editingTaskId !== task.id}
                  onDragStart={(event) => {
                    setDraggedTaskId(task.id)
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', String(task.id))
                  }}
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragOverTaskId(task.id)
                  }}
                  onDrop={(event) => {
                    event.preventDefault()

                    const draggedId = Number(
                      event.dataTransfer.getData('text/plain')
                    )

                    reorderTasks(
                      draggedId,
                      task.id,
                      selectedDate,
                      selectedDayTasks
                    )

                    setDraggedTaskId(null)
                    setDragOverTaskId(null)
                  }}
                  onDragEnd={() => {
                    setDraggedTaskId(null)
                    setDragOverTaskId(null)
                  }}
                >
                  <span className="drag-handle" aria-hidden="true">
                    ⠿
                  </span>

                  {editingTaskId === task.id ? (
                    <>
                      <input
                        type="text"
                        value={editedTaskTitle}
                        onChange={(event) =>
                          setEditedTaskTitle(event.target.value)
                        }
                        autoFocus
                      />

                      <div className="task-actions">
                        <button
                          onClick={() => saveEditedCalendarTask(task.id)}
                        >
                          Save
                        </button>

                        <button
                          onClick={() => {
                            setEditingTaskId(null)
                            setEditedTaskTitle('')
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <label className="task-label">
                        <input
                          type="checkbox"
                          checked={Boolean(task.completed)}
                          onChange={(event) =>
                            toggleCalendarTask(task.id, event.target.checked)
                          }
                        />

                        <span className={task.completed ? 'completed' : ''}>
                          {task.title}
                        </span>
                      </label>

                      <div className="task-actions">
                        <button
                          className="edit-button"
                          onClick={() => startEditingCalendarTask(task)}
                          aria-label={`Edit ${task.title}`}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          onClick={() => deleteCalendarTask(task.id)}
                          aria-label={`Delete ${task.title}`}
                        >
                          ×
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            )}

          </section>

        </main>
      
      ) : activePage === 'tasks' ? (
        <main className="tasks-page">

          {/* Page introduction */}
          <section className="tasks-page-header">
            <div>
              <p className="section-label">TASK MANAGEMENT</p>
              <h2>Manage Your Tasks</h2>
              <p>
                Organize your recurring tasks and manage the
                activities that make up your daily routine.
              </p>
            </div>

            <span className="task-count">
              {defaultTasks.length} active templates
            </span>
          </section>

          {/* Recurring tasks */}
          <section className="tasks-management-card">
            <div className="section-header">
              <div>
                <p className="section-label">DAILY ROUTINE</p>
                <h2>Recurring Tasks</h2>
                <p className="description">
                  These tasks automatically appear on newly
                  initialized daily checklists.
                </p>
              </div>
            </div>

            <form className="task-form" onSubmit={addDefaultTask}>
              <input
                type="text"
                value={newDefaultTask}
                onChange={(event) =>
                  setNewDefaultTask(event.target.value)
                }
                placeholder="Add a recurring task..."
              />

              <button type="submit">Add Task</button>
            </form>

            {defaultTasks.length === 0 ? (
              <p className="empty-message">
                No recurring tasks yet. Add one to get started!
              </p>
            ) : (
              <div className="task-list">
                {defaultTasks.map((task) => (
                  <div className="task-item" key={task.id}>
                    <span>{task.title}</span>

                    <button
                      className="delete-button"
                      onClick={() => deleteDefaultTask(task.id)}
                      aria-label={`Remove recurring task ${task.title}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Task management information */}
          <section className="tasks-info-card">
            <h3>How recurring tasks work</h3>
            <p>
              Recurring tasks are templates for your daily checklists.
              When a new date is initialized, your active templates
              are copied into that day's checklist.
            </p>
            <p>
              Removing a recurring task prevents it from appearing
              on future newly initialized days. Existing daily
              checklists remain unchanged.
            </p>
          </section>

              </main>

              ) : activePage === 'reading' ? (
                <main className="reading-page">
                  {readingLoading ? (
                    <p>Loading reading tracker...</p>
                  ) : (
                    <>
                      <section className="reading-current-card">
                        <div className="section-header">
                          <div>
                            <p className="section-label">CURRENT BOOK</p>
                            <h2>
                              {readingTracker?.book_title || 'No active book'}
                            </h2>
                          </div>

                          <span className="task-count">
                            {readingTracker?.status === 'reading'
                              ? 'Currently reading'
                              : readingTracker?.book_title
                                ? 'Book completed'
                                : 'Ready for a new book'}
                          </span>
                        </div>

                        {readingTracker?.status === 'reading' ? (
                          <>
                            <div className="reading-progress-details">
                              <strong>
                                Next chapter: {readingTracker.current_chapter} of {readingTracker.total_chapters}
                              </strong>
                              <span>
                                {Math.round(
                                  ((readingTracker.current_chapter - 1) /
                                    readingTracker.total_chapters) * 100
                                )}% complete
                              </span>
                            </div>

                            <div className="reading-progress-track">
                              <div
                                className="reading-progress-fill"
                                style={{
                                  width: `${
                                    ((readingTracker.current_chapter - 1) /
                                      readingTracker.total_chapters) * 100
                                  }%`
                                }}
                              />
                            </div>

                            <p className="reading-remaining">
                              {readingTracker.total_chapters - readingTracker.current_chapter + 1} chapters remaining.
                            </p>

                            <p className="description">
                              Complete your reading task to advance to the next chapter.
                            </p>
                          </>
                        ) : readingTracker?.book_title ? (
                          <>
                            <div className="reading-progress-details">
                              <strong>All {readingTracker.total_chapters} chapters completed</strong>
                              <span>100% complete</span>
                            </div>

                            <div className="reading-progress-track">
                              <div
                                className="reading-progress-fill"
                                style={{ width: '100%' }}
                              />
                            </div>

                            <p className="description">
                              You've finished {readingTracker.book_title}! Add another book below to continue.
                            </p>
                          </>
                        ) : (
                          <p className="description">
                            Add a book below to start tracking your reading progress.
                          </p>
                        )}
                      </section>

                      {readingTracker?.status === 'reading' ? (
                        <section className="reading-form-card">
                          <p className="section-label">CURRENTLY READING</p>
                          <h2>Finish your current book first</h2>
                          <p className="description">
                            Once you complete all {readingTracker.total_chapters} chapters
                            of {readingTracker.book_title}, you'll be able to add your next book.
                          </p>
                        </section>
                      ) : (
                        <section className="reading-form-card">
                          <p className="section-label">NEW BOOK</p>
                          <h2>Start a new book</h2>

                          <form className="task-form" onSubmit={addReadingBook}>
                            <input
                              type="text"
                              value={readingBookTitle}
                              onChange={(event) => setReadingBookTitle(event.target.value)}
                              placeholder="Book title"
                              required
                            />

                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={readingTotalChapters}
                              onChange={(event) => setReadingTotalChapters(event.target.value)}
                              placeholder="Total chapters"
                              required
                            />

                            <button type="submit" disabled={readingSaving}>
                              {readingSaving ? 'Saving...' : 'Add Book'}
                            </button>
                          </form>

                          <p className="description">
                            Your new book will start at Chapter 1.
                          </p>
                        </section>
                    )}
                      <section className="reading-history-card">
                        <div className="section-header">
                          <div>
                            <p className="section-label">YOUR LIBRARY</p>
                            <h2>Finished Books</h2>
                          </div>

                          <span className="task-count">
                            {readingTracker?.finished_books?.length || 0} books
                          </span>
                        </div>

                        {!readingTracker?.finished_books ||
                        readingTracker.finished_books.length === 0 ? (
                          <p className="empty-message">
                            You haven't finished any books yet. Completed books will appear here.
                          </p>
                        ) : (
                          <div className="reading-history-list">
                            {readingTracker.finished_books.map((book) => (
                              <div className="reading-history-item" key={book.id}>
                                <div>
                                  <strong>{book.book_title}</strong>
                                  <p>{book.total_chapters} chapters</p>
                                </div>

                                <span>
                                  {new Date(book.completed_at.replace(' ', 'T') + 'Z')
                                    .toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                    })}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                                            <section className="reading-form-card">
                        <p className="section-label">READING HISTORY</p>
                        <h2>Add a previously read book</h2>

                        <form className="task-form" onSubmit={addPastBook}>
                          <input
                            type="text"
                            value={pastBookTitle}
                            onChange={(event) =>
                              setPastBookTitle(event.target.value)
                            }
                            placeholder="Book title"
                            required
                          />

                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={pastBookChapters}
                            onChange={(event) =>
                              setPastBookChapters(event.target.value)
                            }
                            placeholder="Total chapters"
                            required
                          />

                          <input
                            type="date"
                            value={pastBookDate}
                            onChange={(event) =>
                              setPastBookDate(event.target.value)
                            }
                            required
                          />

                          <button type="submit" disabled={pastBookSaving}>
                            {pastBookSaving ? 'Saving...' : 'Add to History'}
                          </button>
                        </form>

                        <p className="description">
                          Add books you've read before using this tracker.
                          This won't affect your current reading progress.
                        </p>
                      </section>
                    </>
                  )}
                </main>

              ) : activePage === 'history' ? (
                <main className="history-page">

          {/* History overview */}
          <section className="history-intro">
            <p className="section-label">YOUR PROGRESS</p>
            <h2>Productivity History</h2>
            <p>
              Review your daily activity and see how consistently
              you're completing your tasks.
            </p>
          </section>

          {/* Statistics */}
          <section className="history-stats">

            <div className="history-stat-card">
              <p className="section-label">COMPLETION RATE</p>
              <h2>{historyCompletionRate}%</h2>
              <p>Across the last 30 days</p>
            </div>

            <div className="history-stat-card">
              <p className="section-label">ACTIVE DAYS</p>
              <h2>{historyActiveDays}</h2>
              <p>Days with recorded tasks</p>
            </div>

            <div className="history-stat-card">
              <p className="section-label">TASKS COMPLETED</p>
              <h2>{historyCompletedTasks}</h2>
              <p>Completed in the last 30 days</p>
            </div>

          </section>

          {/* Recent activity */}
          <section className="history-activity-card">
            <div className="section-header">
              <div>
                <p className="section-label">DAILY BREAKDOWN</p>
                <h2>Recent Activity</h2>
              </div>

              <span className="task-count">
                Last 30 days
              </span>
            </div>

            {historyLoading ? (
              <p className="empty-message">
                Loading your history...
              </p>
            ) : historyData.length === 0 ? (
              <p className="empty-message">
                No productivity history yet. Complete some daily
                tasks and your activity will appear here.
              </p>
            ) : (
              <div className="history-list">
                {[...historyData].reverse().map((day) => {
                  const percentage = day.total_tasks === 0
                    ? 0
                    : Math.round(
                        (day.completed_tasks / day.total_tasks) * 100
                      )

                  const date = new Date(
                    `${day.task_date}T12:00:00`
                  )

                  return (
                    <div
                      className="history-day"
                      key={day.task_date}
                    >
                      <div className="history-day-info">
                        <strong>
                          {date.toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </strong>

                        <span>
                          {day.completed_tasks} of {day.total_tasks} tasks
                        </span>
                      </div>

                      <div className="history-progress">
                        <div
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <span className="history-percentage">
                        {percentage}%
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

        </main>
      
      ) : activePage === 'settings' ? (
        <main className="settings-page">

          <section className="settings-intro">
            <p className="section-label">PREFERENCES</p>
            <h2>Workspace Settings</h2>
            <p>
              Customize your productivity dashboard and
              personalize how you organize your time.
            </p>
          </section>

          <section className="settings-card">
            <div className="settings-section-heading">
              <h3>General</h3>
              <p>Customize your personal workspace.</p>
            </div>

            <div className="setting-item">
              <div>
                <strong>Workspace name</strong>
                <p>Choose a name for your dashboard.</p>
              </div>

              <input
                type="text"
                value={workspaceName}
                onChange={(event) =>
                  setWorkspaceName(event.target.value)
                }
                placeholder="Workspace name"
              />
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-section-heading">
              <h3>Calendar preferences</h3>
              <p>Choose how your calendar is displayed.</p>
            </div>

            <div className="setting-item">
              <div>
                <strong>Default calendar view</strong>
                <p>Choose which view opens by default.</p>
              </div>

              <select
                value={calendarView}
                onChange={(event) =>
                  setCalendarView(event.target.value)
                }
              >
                <option value="month">Month</option>
                <option value="week">Week</option>
              </select>
            </div>

            <div className="setting-item">
              <div>
                <strong>First day of the week</strong>
                <p>Choose your preferred week starting day.</p>
              </div>

              <select
                value={firstDayOfWeek}
                onChange={(event) =>
                  setFirstDayOfWeek(event.target.value)
                }
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
              </select>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-section-heading">
              <h3>Data storage</h3>
              <p>Information about your productivity data.</p>
            </div>

            <div className="setting-item">
              <div>
                <strong>Task database</strong>
                <p>Your tasks are stored locally using SQLite.</p>
              </div>

              <span className="settings-status">Connected</span>
            </div>

            <div className="setting-item">
              <div>
                <strong>Preferences</strong>
                <p>Your workspace settings are saved in this browser.</p>
              </div>

              <span className="settings-status">Local storage</span>
            </div>
          </section>

        </main>
      ) : (
        <main className="placeholder-page">
          <div className="placeholder-card">
            <p className="section-label">COMING SOON</p>
            <h2>{pageTitles[activePage]}</h2>
            <p>
              This section is under development.
              We'll build this functionality next.
            </p>
          </div>
        </main>
      )}
        </div>
      </div>
    </div>
  )
}

export default App
