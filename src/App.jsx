import { useEffect, useRef, useState } from 'react'
import packageJson from '../package.json'
import {
  LayoutDashboard,
  CalendarDays,
  ListChecks,
  BookOpen,
  ChartNoAxesCombined,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  Clock3,
  Sparkles,
  ArrowUpRight,
  Trash2,
  Folder,
  Brain,
  GraduationCap,
  BriefcaseBusiness,
  Dumbbell,
  Code,
  Target,
  Palette,
  HeartPulse,
  Wallet,
  House,
  CircleHelp,
  ChevronDown,
  RefreshCw,
  GripVertical,
  X,
} from 'lucide-react'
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

function getDeadlineStatus(task) {
  if (task.completed || !task.deadline_date) {
    return null
  }

  const today = getToday()

  const deadlineDate = task.deadline_date
  const deadlineTime = task.deadline_time

  if (deadlineDate < today) {
    return 'overdue'
  }

  if (deadlineDate === today) {
    if (deadlineTime) {
      const now = new Date()
      const [hours, minutes] = deadlineTime.split(':').map(Number)

      const deadline = new Date()
      deadline.setHours(hours, minutes, 0, 0)

      return now > deadline ? 'overdue' : 'today'
    }

    return 'today'
  }

  const todayDate = new Date(`${today}T00:00:00`)
  const dueDate = new Date(`${deadlineDate}T00:00:00`)

  const daysUntilDeadline = Math.round(
    (dueDate - todayDate) / (1000 * 60 * 60 * 24)
  )

  return daysUntilDeadline <= 7 ? 'upcoming' : null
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

const dailyQuotes = [
  'Small steps every day lead to big results.',
  'Consistency beats perfection.',
  'Make progress, not excuses.',
  "You don't have to be perfect. Just keep going.",
  'A little progress each day adds up.',
  'Focus on what you can control.',
  'Discipline creates the freedom to grow.',
  'Start where you are. Use what you have.',
  'The best time to begin is now.',
  'Show up for yourself, even on the hard days.',
  "Don't compare your chapter one to someone else's chapter twenty.",
  'Your future is built by what you do today.',
  'One task at a time. One day at a time.',
]


const categoryIcons = {
  folder: Folder,
  brain: Brain,
  'graduation-cap': GraduationCap,
  'briefcase-business': BriefcaseBusiness,
  'book-open': BookOpen,
  dumbbell: Dumbbell,
  code: Code,
  target: Target,
  palette: Palette,
  'heart-pulse': HeartPulse,
  wallet: Wallet,
  house: House,
}

function CategoryIcon({ name, size = 16, ...props }) {
  const Icon = categoryIcons[name] || Folder
  return <Icon size={size} {...props} />
}


function TaskCategory({ categoryId, categories, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(event) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handleClickOutside, true)

    return () => {
      document.removeEventListener('pointerdown', handleClickOutside, true)
    }
  }, [isOpen])

  const category = categories.find(
    (item) => item.id === categoryId
  )

  async function handleChange(newCategoryId) {
    setIsOpen(false)
    await onChange(newCategoryId)
  }

  return (
    <div className="task-category-wrapper" ref={menuRef}>
      <button
        type="button"
        className="task-category-indicator"
        title={category ? category.name : 'Assign category'}
        aria-label={category ? `Category: ${category.name}` : 'Assign category'}
        onClick={(event) => {
          event.stopPropagation()
          setIsOpen((current) => !current)
        }}
      >
        {category ? (
          <CategoryIcon
            name={category.icon}
            size={15}
            style={{ color: category.color }}
          />
        ) : null}
      </button>

      {isOpen && (
        <div
          className="task-category-menu"
          onClick={(event) => {
            event.stopPropagation()
          }}
          onMouseDown={(event) => {
            event.stopPropagation()
          }}
        >
          <button
            type="button"
            onClick={() => handleChange(null)}
          >
            Uncategorized
          </button>

          {categories.map((item) => (
            <button
              type="button"
              key={item.id}
              className={item.id === categoryId ? 'selected' : ''}
              onClick={() => handleChange(item.id)}
            >
              <CategoryIcon
                name={item.icon}
                size={14}
                style={{ color: item.color }}
              />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}


function CategoryIconPicker({ value, onChange }) {
  
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)
  const pickerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(event) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handleClickOutside)

    return () => {
      document.removeEventListener('pointerdown', handleClickOutside)
    }
  }, [isOpen])

  const iconOptions = [
    ['folder', 'Folder'],
    ['brain', 'Brain'],
    ['graduation-cap', 'Graduation'],
    ['briefcase-business', 'Work'],
    ['book-open', 'Reading'],
    ['dumbbell', 'Fitness'],
    ['code', 'Coding'],
    ['target', 'Goals'],
    ['palette', 'Creative'],
    ['heart-pulse', 'Health'],
    ['wallet', 'Finance'],
    ['house', 'Personal'],
  ]

  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(event) {

      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target)
      ) {
        
        setIsOpen(false)
      }
    }

    document.addEventListener('click', handleClickOutside, true)

    return () => {
      document.removeEventListener('click', handleClickOutside, true)
    }
  }, [isOpen])

  return (
    <div className="category-icon-picker-wrapper" ref={pickerRef}>
      <button
        type="button"
        className="category-icon-trigger"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label="Choose category icon"
        aria-expanded={isOpen}
      >
        <CategoryIcon name={value || 'folder'} size={18} />
        <span>Icon</span>
        <ChevronDown size={14} />
      </button>

      {isOpen && (
        <div className="category-icon-picker">
          {iconOptions.map(([icon, label]) => (
            <button
              key={icon}
              type="button"
              className={`category-icon-option ${
                value === icon ? 'selected' : ''
              }`}
              onClick={() => {
                onChange(icon)
                setIsOpen(false)
              }}
            >
              <CategoryIcon name={icon} size={17} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function App() {
  const [tasks, setTasks] = useState([])
  const [defaultTasks, setDefaultTasks] = useState([])
  // Task category state
  const [categories, setCategories] = useState([])
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryIcon, setNewCategoryIcon] = useState('folder')
  const [newCategoryColor, setNewCategoryColor] = useState(() => {
    return localStorage.getItem('accentColor') || '#9683EC'
  })
  const [editingCategoryId, setEditingCategoryId] = useState(null)
  const [editedCategoryName, setEditedCategoryName] = useState('')
  const [editedCategoryIcon, setEditedCategoryIcon] = useState('folder')
  const [editedCategoryColor, setEditedCategoryColor] = useState('#8B5CF6')
  const [newTask, setNewTask] = useState('')
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [editedTaskTitle, setEditedTaskTitle] = useState('')
  const [editedTaskCategoryId, setEditedTaskCategoryId] = useState('')
  const [editedTaskScheduledDate, setEditedTaskScheduledDate] = useState('')
  const [editedTaskScheduledTime, setEditedTaskScheduledTime] = useState('')
  const [editedTaskDeadlineDate, setEditedTaskDeadlineDate] = useState('')
  const [editedTaskDeadlineTime, setEditedTaskDeadlineTime] = useState('')
  const [newDefaultTask, setNewDefaultTask] = useState('')
  const [editingDefaultTaskId, setEditingDefaultTaskId] = useState(null)
  const [editedDefaultTaskTitle, setEditedDefaultTaskTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [initialLoadError, setInitialLoadError] = useState('')
  const [error, setError] = useState('')
  const appVersion = packageJson.version

  const [deadlineFilter, setDeadlineFilter] = useState('all')

  const [newTaskCategoryId, setNewTaskCategoryId] = useState('')
  const [newTaskScheduledDate, setNewTaskScheduledDate] = useState('')
  const [newTaskScheduledTime, setNewTaskScheduledTime] = useState('')
  const [newTaskDeadlineDate, setNewTaskDeadlineDate] = useState('')
  const [newTaskDeadlineTime, setNewTaskDeadlineTime] = useState('')
  const [showTaskScheduling, setShowTaskScheduling] = useState(false)
  const [newCalendarTaskCategoryId, setNewCalendarTaskCategoryId] = useState('')
  const [newCalendarTaskScheduledDate, setNewCalendarTaskScheduledDate] = useState('')
  const [newCalendarTaskScheduledTime, setNewCalendarTaskScheduledTime] = useState('')
  const [newCalendarTaskDeadlineDate, setNewCalendarTaskDeadlineDate] = useState('')
  const [newCalendarTaskDeadlineTime, setNewCalendarTaskDeadlineTime] = useState('')
  const [showCalendarTaskScheduling, setShowCalendarTaskScheduling] = useState(false)
  const [newDefaultTaskCategoryId, setNewDefaultTaskCategoryId] = useState('')

  const [taskFilter, setTaskFilter] = useState('all')

  const [draggedTaskId, setDraggedTaskId] = useState(null)
  const [draggedAppleEventId, setDraggedAppleEventId] = useState(null)
  const [draggedDefaultTaskId, setDraggedDefaultTaskId] = useState(null)
  const [todayMixedOrderIds, setTodayMixedOrderIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`kaizen-mixed-order-${getToday()}`)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [calendarManualOrderByDate, setCalendarManualOrderByDate] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('kaizen-calendar-manual-orders') || '{}')
    } catch {
      return {}
    }
  })
  const [defaultDropSlotIndex, setDefaultDropSlotIndex] = useState(null)
  const [dropSlotIndex, setDropSlotIndex] = useState(null)
  const dropSlotIndexRef = useRef(null)

  const [appleCalendars, setAppleCalendars] = useState([])
  const [appleCalendarsLoading, setAppleCalendarsLoading] = useState(false)
  const [appleCalendarSyncError, setAppleCalendarSyncError] = useState('')

  const [dailyQuote] = useState(() => {
    const randomIndex = Math.floor(Math.random() * dailyQuotes.length)
    return dailyQuotes[randomIndex]
  })

  function updateDropSlot(index) {
    // Avoid redundant state updates while the pointer remains in one slot.
    if (dropSlotIndexRef.current === index) return
    dropSlotIndexRef.current = index
    setDropSlotIndex(index)
  }

  function clearDragState() {
    setDraggedTaskId(null)
    setDraggedAppleEventId(null)
    updateDropSlot(null)
  }

  // Dashboard and today's Calendar share one mixed order of Kaizen tasks
  // and Apple Calendar events. The order is stored locally because Apple
  // Calendar owns the event records and the existing API only saves task order.
  function getMixedItemKey(entry) {
    return `${entry.type}:${entry.item.id}`
  }

  function getTodayMixedDropClass(itemType, itemId) {
    if (dropSlotIndex === null || (draggedTaskId === null && draggedAppleEventId === null)) {
      return ''
    }

    const draggedKey = draggedAppleEventId !== null
      ? `event:${draggedAppleEventId}`
      : `task:${draggedTaskId}`
    const remaining = todayMixedSchedule.filter(
      (entry) => getMixedItemKey(entry) !== draggedKey
    )
    const entryIndex = remaining.findIndex(
      (entry) => getMixedItemKey(entry) === `${itemType}:${itemId}`
    )

    if (entryIndex === -1) return ''
    if (entryIndex === dropSlotIndex) return 'drop-slot-before'
    if (dropSlotIndex === remaining.length && entryIndex === remaining.length - 1) {
      return 'drop-slot-after'
    }
    return ''
  }

  function updateTodayMixedDropSlot(event, itemType, itemId) {
    if (draggedTaskId === null && draggedAppleEventId === null) return

    const draggedKey = draggedAppleEventId !== null
      ? `event:${draggedAppleEventId}`
      : `task:${draggedTaskId}`
    const targetKey = `${itemType}:${itemId}`
    if (draggedKey === targetKey) return

    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'

    const remaining = todayMixedSchedule.filter(
      (entry) => getMixedItemKey(entry) !== draggedKey
    )
    const targetIndex = remaining.findIndex(
      (entry) => getMixedItemKey(entry) === targetKey
    )
    if (targetIndex === -1) return

    const rect = event.currentTarget.getBoundingClientRect()
    const isAfter = event.clientY >= rect.top + rect.height / 2
    updateDropSlot(targetIndex + (isAfter ? 1 : 0))
  }

  async function reorderTodayMixedSchedule(dragPayload, insertionIndex) {
    if (insertionIndex === null || !dragPayload) return

    const [dragType, ...idParts] = dragPayload.split(':')
    const draggedId = idParts.join(':')
    if (!['task', 'event'].includes(dragType) || !draggedId) return

    const draggedKey = `${dragType}:${draggedId}`
    const remaining = todayMixedSchedule.filter(
      (entry) => getMixedItemKey(entry) !== draggedKey
    )
    const draggedEntry = todayMixedSchedule.find(
      (entry) => getMixedItemKey(entry) === draggedKey
    )
    if (!draggedEntry) return

    const next = [...remaining]
    const insertAt = Math.max(0, Math.min(insertionIndex, next.length))
    next.splice(insertAt, 0, draggedEntry)

    const nextIds = next.map(getMixedItemKey)
    setTodayMixedOrderIds(nextIds)
    try {
      localStorage.setItem(`kaizen-mixed-order-${getToday()}`, JSON.stringify(nextIds))
    } catch (error) {
      console.error('Could not save the mixed Dashboard/Calendar order:', error)
    }

    // Keep the server-side Kaizen task ordering in sync as well.
    const orderedTasks = next
      .filter((entry) => entry.type === 'task')
      .map((entry) => entry.item)
    await saveCalendarTaskOrder(orderedTasks, getToday())
  }

  // Reorder any Kaizen task or Apple Calendar event on a non-today date.
  // The complete mixed order is stored locally so timed tasks are not forced
  // back into chronological order after a manual drag.
  async function reorderSelectedDayMixedSchedule(dragPayload, insertionIndex) {
    if (insertionIndex === null || !dragPayload || isSelectedDateToday) return

    const [dragType, ...idParts] = dragPayload.split(':')
    const draggedId = idParts.join(':')
    if (!['task', 'event'].includes(dragType) || !draggedId) return

    const draggedKey = `${dragType}:${draggedId}`
    const currentSchedule = selectedDayScheduleWithUnanchored
    const draggedEntry = currentSchedule.find(
      (entry) => getMixedItemKey(entry) === draggedKey
    )
    if (!draggedEntry) return

    const next = currentSchedule.filter(
      (entry) => getMixedItemKey(entry) !== draggedKey
    )
    next.splice(Math.max(0, Math.min(insertionIndex, next.length)), 0, draggedEntry)

    const nextOrder = next.map(getMixedItemKey)
    setCalendarManualOrderByDate((current) => {
      const updated = { ...current, [selectedDate]: nextOrder }
      try {
        localStorage.setItem('kaizen-calendar-manual-orders', JSON.stringify(updated))
      } catch (error) {
        console.error('Could not save Calendar order:', error)
      }
      return updated
    })

    const orderedTasks = next
      .filter((entry) => entry.type === 'task')
      .map((entry) => entry.item)
    await saveCalendarTaskOrder(orderedTasks, selectedDate)
  }

  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [visiblePages, setVisiblePages] = useState(() => {
    const savedPages = localStorage.getItem('visiblePages')

    if (savedPages) {
      try {
        return {
          dashboard: true,
          calendar: true,
          tasks: true,
          reading: true,
          history: true,
          ...JSON.parse(savedPages),
        }
      } catch {
        // Fall back to showing all pages.
      }
    }

    return {
      dashboard: true,
      calendar: true,
      tasks: true,
      reading: true,
      history: true,
    }
  })

  const filteredTasks = tasks.filter((task) => {
    // Existing completion filter
    if (taskFilter === 'completed' && !task.completed) {
      return false
    }

    if (taskFilter === 'remaining' && task.completed) {
      return false
    }

    // Deadline filters
    if (deadlineFilter !== 'all') {
      const status = getDeadlineStatus(task)

      if (status !== deadlineFilter) {
        return false
      }
    }

    return true
  })

  // Settings state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark'
  })

  const [accentColor, setAccentColor] = useState(() => {
    return localStorage.getItem('accentColor') || '#9683EC'
  })

  const [secondaryAccentColor, setSecondaryAccentColor] = useState(() => {
    return localStorage.getItem('secondaryAccentColor') || '#4CCB91'
  })

  const [firstDayOfWeek, setFirstDayOfWeek] = useState(() => {
    return localStorage.getItem('firstDayOfWeek') || 'monday'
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
  const [appleCalendarEvents, setAppleCalendarEvents] = useState([])
  const [todayAppleCalendarEventsState, setTodayAppleCalendarEventsState] = useState([])
  const [syncingAppleCalendar, setSyncingAppleCalendar] = useState(false)

  // History state
  const [historyData, setHistoryData] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [analyticsData, setAnalyticsData] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsPeriod, setAnalyticsPeriod] = useState('monthly')
  const [analyticsMetric, setAnalyticsMetric] = useState('tasks')
  const [readingGoalDraft, setReadingGoalDraft] = useState({
    daily_chapter_target: 1,
    weekly_reading_days_target: 5,
  })
  const [savingReadingGoals, setSavingReadingGoals] = useState(false)

  // Reading tracker state
  const [readingData, setReadingData] = useState({
    books: [],
    finished_books: [],
  })
  const [readingLoading, setReadingLoading] = useState(true)
  const [addingNextChapter, setAddingNextChapter] = useState(false)
  const [readingBookTitle, setReadingBookTitle] = useState('')
  const [readingTotalChapters, setReadingTotalChapters] = useState('')
  const [readingCurrentChapter, setReadingCurrentChapter] = useState('')
  const [readingSaving, setReadingSaving] = useState(false)
  const [pastBookTitle, setPastBookTitle] = useState('')
  const [pastBookChapters, setPastBookChapters] = useState('')
  const [pastBookDate, setPastBookDate] = useState('')
  const [pastBookSaving, setPastBookSaving] = useState(false)
  

  const [selectedDayTasks, setSelectedDayTasks] = useState([])
  const [selectedDayLoading, setSelectedDayLoading] = useState(false)
  const [newCalendarTask, setNewCalendarTask] = useState('')

  const isSelectedDateToday = selectedDate === getToday()

  // Today's Calendar list reads the exact same task state as the Dashboard.
  // Other dates continue to use the independently loaded selected-day tasks.
  const selectedDayTasksForDisplay = isSelectedDateToday
    ? tasks
    : selectedDayTasks

  // Keep today's events independent from the currently visible calendar range.
  // This prevents navigating to another week/month from changing the Dashboard.
  const selectedDayEventSource = isSelectedDateToday
    ? todayAppleCalendarEventsState
    : appleCalendarEvents

  const selectedDayAppleEvents = selectedDayEventSource.filter((event) => {
    const dayStart = new Date(`${selectedDate}T00:00:00`)
    const dayEnd = new Date(dayStart)
    dayEnd.setDate(dayEnd.getDate() + 1)

    const eventStart = new Date(event.start_date)
    const eventEnd = new Date(event.end_date)

    return eventStart < dayEnd && eventEnd > dayStart
  })

  async function syncAppleCalendar({ silent = false } = {}) {
    try {
      setSyncingAppleCalendar(true)
      if (!silent) setError('')

      const response = await fetch('/api/apple-calendar/sync', {
        method: 'POST',
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Could not sync Apple Calendar. Check Calendar permissions and try again.')
      }
      setAppleCalendarSyncError('')

      // Calendar is an optional integration: refresh it after the core
      // dashboard has loaded rather than blocking the initial experience.
      await Promise.all([
        fetchCalendarData(),
        fetchTasks(),
        fetchSelectedDayTasks(),
      ])
      return true
    } catch (err) {
      console.warn('Apple Calendar sync failed:', err)
      setAppleCalendarSyncError(err.message || 'Could not sync Apple Calendar.')
      if (!silent) setError(err.message || 'Could not sync Apple Calendar.')
      return false
    } finally {
      setSyncingAppleCalendar(false)
    }
  }
  
  // Build the chronological schedule from Apple Calendar events
  // and Kaizen tasks that have scheduled times.
  const baseSchedule = [
    ...selectedDayAppleEvents.map((event) => ({
      type: 'event',
      item: event,
      sortTime: event.is_all_day
        ? Number.POSITIVE_INFINITY
        : new Date(event.start_date).getTime(),
    })),

    ...selectedDayTasksForDisplay
      .filter((task) => task.scheduled_time)
      .map((task) => ({
        type: 'task',
        item: task,
        sortTime: new Date(
          `${task.scheduled_date || selectedDate}T${task.scheduled_time}`
        ).getTime(),
      })),
  ].sort((a, b) => a.sortTime - b.sortTime)

  // Build a combined schedule with untimed tasks inserted
  // relative to either Apple Calendar events or timed Kaizen tasks.
  
  // Insert untimed tasks around their anchored schedule entries.
  const selectedDaySchedule = baseSchedule.flatMap((entry) => {
    const tasksBefore = selectedDayTasksForDisplay
      .filter(
        (task) =>
          !task.scheduled_time &&
          task.calendar_anchor_side === 'before' &&
          (
            (entry.type === 'event' &&
              task.calendar_anchor_id === entry.item.id) ||
            (entry.type === 'task' &&
              task.task_anchor_id === entry.item.id)
          )
      )
      .map((task) => ({
        type: 'task',
        item: task,
      }))

    const tasksAfter = selectedDayTasksForDisplay
      .filter(
        (task) =>
          !task.scheduled_time &&
          task.calendar_anchor_side === 'after' &&
          (
            (entry.type === 'event' &&
              task.calendar_anchor_id === entry.item.id) ||
            (entry.type === 'task' &&
              task.task_anchor_id === entry.item.id)
          )
      )
      .map((task) => ({
        type: 'task',
        item: task,
      }))

    return [
      ...tasksBefore,
      entry,
      ...tasksAfter,
    ]
  })

  // Tasks without a valid anchor remain at the bottom.
  const unanchoredTasks = selectedDayTasksForDisplay
    .filter(
      (task) =>
        !task.scheduled_time &&
        !selectedDaySchedule.some(
          (entry) =>
            (entry.type === 'event' &&
              entry.item.id === task.calendar_anchor_id) ||
            (entry.type === 'task' &&
              entry.item.id === task.task_anchor_id)
        )
    )
    .map((task) => ({
      type: 'task',
      item: task,
    }))

  const todayMixedBaseSchedule = [
    ...tasks.map((task) => ({ type: 'task', item: task })),
    ...todayAppleCalendarEventsState
      .filter((event) => {
        const dayStart = new Date(`${getToday()}T00:00:00`)
        const dayEnd = new Date(dayStart)
        dayEnd.setDate(dayEnd.getDate() + 1)
        return new Date(event.start_date) < dayEnd && new Date(event.end_date) > dayStart
      })
      .map((event) => ({ type: 'event', item: event })),
  ]

  const todayMixedSchedule = (() => {
    const byKey = new Map(
      todayMixedBaseSchedule.map((entry) => [getMixedItemKey(entry), entry])
    )
    const ordered = todayMixedOrderIds
      .map((key) => byKey.get(key))
      .filter(Boolean)
    const included = new Set(ordered.map(getMixedItemKey))
    return [
      ...ordered,
      ...todayMixedBaseSchedule.filter(
        (entry) => !included.has(getMixedItemKey(entry))
      ),
    ]
  })()

  // Today's Dashboard and Calendar render the exact same interleaved order.
  // Other dates retain their chronological and anchored schedule.
  const selectedDayScheduleWithUnanchored = (() => {
    if (isSelectedDateToday) return todayMixedSchedule

    const baseSchedule = [...selectedDaySchedule, ...unanchoredTasks]
    const savedOrder = calendarManualOrderByDate[selectedDate]
    if (!Array.isArray(savedOrder) || savedOrder.length === 0) {
      return baseSchedule
    }

    const byKey = new Map(
      baseSchedule.map((entry) => [getMixedItemKey(entry), entry])
    )
    const ordered = savedOrder
      .map((key) => byKey.get(key))
      .filter(Boolean)
    const included = new Set(ordered.map(getMixedItemKey))
    return [
      ...ordered,
      ...baseSchedule.filter((entry) => !included.has(getMixedItemKey(entry))),
    ]
  })()

  const selectedDayDisplayTasks = selectedDayScheduleWithUnanchored
    .filter((entry) => entry.type === 'task')
    .map((entry) => entry.item)


  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'tasks', label: 'Tasks', icon: ListChecks },
    { id: 'reading', label: 'Reading', icon: BookOpen },
    { id: 'history', label: 'History', icon: ChartNoAxesCombined },
    { id: 'settings', label: 'Settings', icon: Settings2 },
  ]

  const pageTitles = {
    dashboard: 'Dashboard',
    calendar: 'Calendar',
    tasks: 'Tasks',
    history: 'History',
    reading: 'Reading Tracker',
    settings: 'Settings',
  }

  const pageDescriptions = {
    calendar: 'Plan and organize your schedule.',
    tasks: 'Keep track of the tasks that make up your daily routine.',
    history: 'Review your productivity and progress over time.',
    reading: 'Track your books and reading progress.',
    settings: 'Personalize your dashboard and manage your preferences.',
  }

  const today = getToday()

  // Load essential dashboard data immediately. Apple Calendar sync runs
  // separately after this request so missing permissions or slow syncs do
  // not hold the user's checklist hostage.
  async function fetchTasks() {
    try {
      const [dailyResponse, defaultResponse] = await Promise.all([
        fetch(`/api/daily-tasks?date=${today}`),
        fetch('/api/default-tasks'),
      ])

      if (!dailyResponse.ok || !defaultResponse.ok) {
        throw new Error('Kaizen could not load your tasks. Check your connection and try again.')
      }

      const [dailyData, defaultData] = await Promise.all([
        dailyResponse.json(),
        defaultResponse.json(),
      ])

      setTasks(dailyData)
      setDefaultTasks(defaultData)
      setInitialLoadError('')

      // Calendar events are supplemental. Fetch them independently so a
      // Calendar API issue never prevents the checklist from appearing.
      void fetch(`/api/apple-calendar?start=${today}&end=${today}`)
        .then(async (response) => {
          if (!response.ok) throw new Error('Could not load Apple Calendar events.')
          return response.json()
        })
        .then((eventsData) => {
          setTodayAppleCalendarEventsState(eventsData)
          setAppleCalendarEvents(eventsData)
        })
        .catch((calendarError) => {
          console.warn('Apple Calendar events could not be loaded:', calendarError)
        })

      return true
    } catch (err) {
      console.error('Dashboard loading error:', err)
      setInitialLoadError(err.message || 'Could not load your dashboard.')
      return false
    } finally {
      setLoading(false)
    }
  }

  // Fetch task categories
  async function fetchCategories() {
    try {
      const response = await fetch('/api/categories')

      if (!response.ok) {
        throw new Error('Failed to retrieve task categories')
      }

      const data = await response.json()
      setCategories(data)
    } catch (err) {
      setError(err.message)
    }
  }

  const fetchAppleCalendars = async () => {
    try {
      setAppleCalendarsLoading(true)

      const response = await fetch('http://localhost:3001/api/apple-calendar/calendars')

      if (!response.ok) {
        throw new Error('Failed to fetch Apple Calendars.')
      }

      const data = await response.json()

console.log('Apple Calendars API response:', data)

setAppleCalendars(data)
    } catch (error) {
      console.error('Apple Calendar retrieval error:', error)
      setAppleCalendarSyncError(error.message || 'Could not load Apple Calendars.')
    } finally {
      setAppleCalendarsLoading(false)
    }
  }

  async function addCategory(event) {
    event.preventDefault()

    if (!newCategoryName.trim()) return

    try {
      setError('')

      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          icon: newCategoryIcon,
          color: newCategoryColor,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create category')
      }

      const category = await response.json()
      setCategories((current) => [...current, category])
      setNewCategoryName('')
      setNewCategoryIcon('folder')
      setNewCategoryColor(accentColor)
    } catch (err) {
      setError(err.message)
    }
  }

  function startEditingCategory(category) {
    setEditingCategoryId(category.id)
    setEditedCategoryName(category.name)
    setEditedCategoryIcon(category.icon)
    setEditedCategoryColor(category.color)
  }

  function cancelEditingCategory() {
    setEditingCategoryId(null)
    setEditedCategoryName('')
    setEditedCategoryIcon('folder')
    setEditedCategoryColor('#8B5CF6')
  }

  async function saveCategoryEdit(id) {
    if (!editedCategoryName.trim()) return

    try {
      setError('')

      const response = await fetch(`/api/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editedCategoryName.trim(),
          icon: editedCategoryIcon,
          color: editedCategoryColor,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to update category')
      }

      const updatedCategory = await response.json()

      setCategories((current) =>
        current.map((category) =>
          category.id === id ? updatedCategory : category
        )
      )

      cancelEditingCategory()
    } catch (err) {
      setError(err.message)
    }
  }

  async function deleteCategory(id) {
    if (!window.confirm(
      'Are you sure you want to delete this category? Tasks assigned to it will become uncategorized.'
    )) {
      return
    }

    try {
      setError('')

      const response = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to delete category')
      }

      setCategories((current) =>
        current.filter((category) => category.id !== id)
      )

      // Keep the current task lists in sync with the database.
      setTasks((current) =>
        current.map((task) =>
          task.category_id === id ? { ...task, category_id: null } : task
        )
      )

      setSelectedDayTasks((current) =>
        current.map((task) =>
          task.category_id === id ? { ...task, category_id: null } : task
        )
      )

      setDefaultTasks((current) =>
        current.map((task) =>
          task.category_id === id ? { ...task, category_id: null } : task
        )
      )

      if (editingCategoryId === id) {
        cancelEditingCategory()
      }
    } catch (err) {
      setError(err.message)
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

      const [tasksResponse, eventsResponse] = await Promise.all([
        fetch(`/api/daily-tasks/calendar?start=${start}&end=${end}`),
        fetch(`/api/apple-calendar?start=${start}&end=${end}`),
      ])

      if (!tasksResponse.ok) {
        throw new Error('Failed to retrieve calendar data')
      }

      if (!eventsResponse.ok) {
        throw new Error('Failed to retrieve Apple Calendar events')
      }

      const [tasksData, eventsData] = await Promise.all([
        tasksResponse.json(),
        eventsResponse.json(),
      ])

      setCalendarData(tasksData)
      setAppleCalendarEvents(eventsData)
    } catch (err) {
      setError(err.message)
    } finally {
      setCalendarLoading(false)
    }
  }

  // Fetch productivity history and all-time analytics from one consistent source.
  async function fetchHistoryData() {
    try {
      setHistoryLoading(true)
      setAnalyticsLoading(true)
      setError('')

      const analyticsResponse = await fetch('/api/analytics')

      if (!analyticsResponse.ok) {
        throw new Error('Failed to retrieve analytics')
      }

      const analytics = await analyticsResponse.json()

      setAnalyticsData(analytics)

      // The analytics endpoint returns a zero-filled 90-day series. Use its
      // latest 30 days for Recent Activity so empty days appear and deadline
      // summaries from the calendar endpoint cannot be mistaken for tasks.
      const recentHistory = (analytics.daily ?? []).slice(-30).map((day) => ({
        task_date: day.date,
        total_tasks: day.total_tasks,
        completed_tasks: day.completed_tasks,
      }))
      setHistoryData(recentHistory)

      if (analytics.reading?.goals) {
        setReadingGoalDraft({
          daily_chapter_target:
            analytics.reading.goals.daily_chapter_target,
          weekly_reading_days_target:
            analytics.reading.goals.weekly_reading_days_target,
        })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setHistoryLoading(false)
      setAnalyticsLoading(false)
    }
  }

  async function saveReadingGoals() {
    try {
      setSavingReadingGoals(true)
      setError('')

      const response = await fetch('/api/analytics/reading-goals', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(readingGoalDraft),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update reading goals')
      }

      await fetchHistoryData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingReadingGoals(false)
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
      setReadingData(data)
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
    fetchReadingTracker()
    fetchCategories()

    let cancelled = false
    fetchTasks().then((loaded) => {
      if (loaded && !cancelled) {
        // Do not block the initial render on macOS Calendar permissions.
        void syncAppleCalendar({ silent: true })
      }
    })

    return () => {
      cancelled = true
    }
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

  useEffect(() => {
    const handleOutsideClick = (event) => {
      document.querySelectorAll('.task-menu[open]').forEach((menu) => {
        if (!menu.contains(event.target)) {
          menu.removeAttribute('open')
        }
      })
    }

    document.addEventListener('pointerdown', handleOutsideClick)

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
    }
  }, [])


  // Apply and save appearance preferences
  useEffect(() => {
    localStorage.setItem('theme', theme)
    localStorage.setItem('accentColor', accentColor)
    localStorage.setItem('secondaryAccentColor', secondaryAccentColor)

    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.setProperty('--accent', accentColor)
    document.documentElement.style.setProperty('--success', secondaryAccentColor)
  }, [theme, accentColor, secondaryAccentColor])

  // Save calendar view preference
  useEffect(() => {
    localStorage.setItem('defaultCalendarView', calendarView)
  }, [calendarView])

  // Save first day of week preference
  useEffect(() => {
    localStorage.setItem('firstDayOfWeek', firstDayOfWeek)
  }, [firstDayOfWeek])

  // Save sidebar page visibility preferences
  useEffect(() => {
    localStorage.setItem('visiblePages', JSON.stringify(visiblePages))
  }, [visiblePages])

  // Update the current page if it becomes hidden
  useEffect(() => {
    if (activePage !== 'settings' && !visiblePages[activePage]) {
      setActivePage('dashboard')
    }
  }, [activePage, visiblePages])

  useEffect(() => {
    if (activePage === 'settings') {
      fetchAppleCalendars()
    }
  }, [activePage])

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
          date: selectedDate,
          category_id: newTaskCategoryId
            ? Number(newTaskCategoryId)
            : null,
          scheduled_date: newTaskScheduledDate || null,
          scheduled_time: newTaskScheduledTime || null,
          deadline_date: newTaskDeadlineDate || null,
          deadline_time: newTaskDeadlineTime || null,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || data.message || 'Failed to add daily task')
      }

      const task = await response.json()

      // Refresh the selected calendar day's tasks.
      const selectedResponse = await fetch(
        `/api/daily-tasks?date=${selectedDate}`
      )

      if (!selectedResponse.ok) {
        throw new Error('Failed to refresh selected day tasks')
      }

      const selectedTasks = await selectedResponse.json()
      setSelectedDayTasks(selectedTasks)

      // Fetch today's tasks in their saved database order.
      const tasksResponse = await fetch(
        `/api/daily-tasks?date=${today}`
      )

      if (!tasksResponse.ok) {
        throw new Error('Failed to refresh today\'s tasks')
      }

      const updatedTasks = await tasksResponse.json()

      setTasks(updatedTasks)

      setNewTask('')
      setNewTaskCategoryId('')
      setNewTaskScheduledDate('')
      setNewTaskScheduledTime('')
      setNewTaskDeadlineDate('')
      setNewTaskDeadlineTime('')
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
      await fetchReadingTracker()
    } catch (err) {
      setError(err.message)
    }
  }

  // Update the category assigned to a daily task
  async function updateTaskCategory(taskId, categoryId) {
    try {
      setError('')

      const response = await fetch(`/api/daily-tasks/${taskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category_id: categoryId,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to update task category')
      }

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === taskId
            ? { ...task, category_id: categoryId }
            : task
        )
      )

      setSelectedDayTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === taskId
            ? { ...task, category_id: categoryId }
            : task
        )
      )
    } catch (err) {
      setError(err.message)
    }
  }

  // Update the category assigned to a recurring task
  async function updateDefaultTaskCategory(taskId, categoryId) {
    try {
      setError('')

      const response = await fetch(`/api/default-tasks/${taskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category_id: categoryId,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to update recurring task category')
      }

      setDefaultTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === taskId
            ? { ...task, category_id: categoryId }
            : task
        )
      )
    } catch (err) {
      setError(err.message)
    }
  }

  
  // Delete a task from today's checklist
  async function deleteTask(id) {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return
    }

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
        body: JSON.stringify({
          title: newDefaultTask,
          category_id: newDefaultTaskCategoryId
            ? Number(newDefaultTaskCategoryId)
            : null,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to add recurring task')
      }

      const task = await response.json()

      // 2. Update the recurring tasks list
      setDefaultTasks((currentTasks) => [...currentTasks, task])

      // 3. Fetch today's checklist
      const dailyResponse = await fetch(
        `/api/daily-tasks?date=${getToday()}`
      )

      if (!dailyResponse.ok) {
        throw new Error('Failed to synchronize today\'s checklist')
      }

      const dailyData = await dailyResponse.json()
      setTasks(dailyData)

      setNewDefaultTask('')
      setNewDefaultTaskCategoryId('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Deactivate a recurring default task
  async function deleteDefaultTask(id) {
    if (!window.confirm(
      'Are you sure you want to remove this recurring task? It will no longer generate future daily tasks.'
    )) {
      return
    }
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

  async function toggleDefaultTask(id, active) {
    try {
      setError('')

      const response = await fetch(`/api/default-tasks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ active }),
      })

      if (!response.ok) {
        throw new Error('Failed to update recurring task')
      }

      const updatedTask = await response.json()

      setDefaultTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )
    } catch (err) {
      setError(err.message)
    }
  }

  // Reorder recurring task templates using the same insertion-slot behavior
  // as the Calendar list, including insertion before the first item.
  async function reorderDefaultTasks(draggedId, insertionIndex) {
    if (draggedId === null || insertionIndex === null) return

    const previousTasks = defaultTasks
    const remainingTasks = defaultTasks.filter((task) => task.id !== draggedId)
    const draggedTask = defaultTasks.find((task) => task.id === draggedId)
    if (!draggedTask) return

    const nextTasks = [...remainingTasks]
    const insertAt = Math.max(0, Math.min(insertionIndex, nextTasks.length))
    nextTasks.splice(insertAt, 0, draggedTask)

    const positionedTasks = nextTasks.map((task, index) => ({
      ...task,
      position: index,
    }))

    setDefaultTasks(positionedTasks)
    setDraggedDefaultTaskId(null)
    setDefaultDropSlotIndex(null)

    try {
      const response = await fetch('/api/default-tasks/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskIds: positionedTasks.map((task) => task.id) }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to save recurring task order')
      }

      const savedTasks = await response.json()
      setDefaultTasks(savedTasks)
    } catch (err) {
      setDefaultTasks(previousTasks)
      setError(err.message)
    }
  }

  function getDefaultTaskDropClass(task) {
    if (draggedDefaultTaskId === null || defaultDropSlotIndex === null) return ''

    const remaining = defaultTasks.filter(
      (item) => item.id !== draggedDefaultTaskId
    )
    const index = remaining.findIndex((item) => item.id === task.id)
    if (index === -1) return ''
    if (index === defaultDropSlotIndex) return 'drop-slot-before'
    if (
      defaultDropSlotIndex === remaining.length &&
      index === remaining.length - 1
    ) return 'drop-slot-after'
    return ''
  }

  function startEditingDefaultTask(task) {
    setEditingDefaultTaskId(task.id)
    setEditedDefaultTaskTitle(task.title)
  }

  function cancelEditingDefaultTask() {
    setEditingDefaultTaskId(null)
    setEditedDefaultTaskTitle('')
  }

  async function saveDefaultTaskEdit(id) {
    if (!editedDefaultTaskTitle.trim()) {
      setError('Task title cannot be empty')
      return
    }

    try {
      setError('')

      const response = await fetch(`/api/default-tasks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: editedDefaultTaskTitle.trim(),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to update recurring task')
      }

      const updatedTask = await response.json()

      setDefaultTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )

      setEditingDefaultTaskId(null)
      setEditedDefaultTaskTitle('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function addReadingBook(event) {
    event.preventDefault()

    if (readingSaving) return

    if (!readingBookTitle.trim() || !readingTotalChapters) return

    const chapters = Number(readingTotalChapters)

    if (!Number.isInteger(chapters) || chapters < 1) {
      setError('Enter a valid positive whole number of chapters')
      return
    }

    const currentChapter = readingCurrentChapter.trim()
      ? Number(readingCurrentChapter)
      : 1

    if (
      !Number.isInteger(currentChapter) ||
      currentChapter < 1 ||
      currentChapter > chapters
    ) {
      setError('Current chapter must be between 1 and the total number of chapters')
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
          totalChapters: chapters,
          currentChapter: readingCurrentChapter.trim()
            ? Number(readingCurrentChapter)
            : 1,
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to save book')
      }

      await response.json()

      setReadingBookTitle('')
      setReadingTotalChapters('')
      setReadingCurrentChapter('')

      // Refresh the book collection and today's checklist.
      await Promise.all([
        fetchReadingTracker(),
        fetchTasks(),
      ])
    } catch (err) {
      setError(err.message)
    } finally {
      setReadingSaving(false)
    }
  }

  async function deleteReadingBook(bookId) {
    if (!window.confirm('Remove this book and all of its chapter tasks?')) {
      return
    }

    try {
      const response = await fetch(`/api/reading-tracker/${bookId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to remove book')
      }

      await Promise.all([fetchReadingTracker(), fetchTasks()])
    } catch (err) {
      setError(err.message)
    }
  }

  async function deleteFinishedBook(bookId) {
    if (!window.confirm('Remove this book from your completed history?')) {
      return
    }

    try {
      const response = await fetch(`/api/reading-tracker/history/${bookId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to remove finished book')
      }

      await Promise.all([fetchReadingTracker(), fetchTasks()])
    } catch (err) {
      setError(err.message)
    }
  }

  // Add the next chapter to today's checklist
  async function addNextChapter(bookId) {
    try {
      setAddingNextChapter(true)
      setError('')

      const response = await fetch('/api/daily-tasks/next-chapter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ bookId }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to add the next chapter')
      }

      // Refresh today's checklist and reading progress.
      await Promise.all([
        fetchTasks(),
        fetchReadingTracker(),
      ])
    } catch (err) {
      setError(err.message)
    } finally {
      setAddingNextChapter(false)
    }
  }

  async function updateBookStatus(bookId, status) {
    try {
      setError('')

      const response = await fetch(`/api/reading-tracker/${bookId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to update book status')
      }

      await Promise.all([
        fetchReadingTracker(),
        fetchTasks(),
      ])
    } catch (err) {
      setError(err.message)
    }
  }

  function getNextChapterBook(task, currentTasks) {
    if (
      !task.default_task_id ||
      !task.reading_chapter ||
      !task.completed ||
      !task.reading_advanced
    ) {
      return null
    }

    const book = readingData.books.find((item) =>
      item.default_task_id === task.default_task_id &&
      item.status === 'reading' &&
      item.current_chapter === task.reading_chapter + 1
    )

    if (!book) return null

    const nextChapterAlreadyAdded = currentTasks.some((item) =>
      item.default_task_id === book.default_task_id &&
      item.reading_chapter === book.current_chapter
    )

    return nextChapterAlreadyAdded ? null : book
  }

// Add a previously read book to finished-book history
async function addPastBook(event) {
  event.preventDefault()

  if (!pastBookTitle.trim()) return

  let chapters = null

  if (pastBookChapters.trim()) {
    chapters = Number(pastBookChapters)

    if (!Number.isInteger(chapters) || chapters < 1) {
      setError('Enter a valid positive whole number of chapters')
      return
    }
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
        completedDate: pastBookDate || null,
      }),
    })

    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || 'Failed to add past book')
    }

    const book = await response.json()

    setReadingData((current) => ({
      ...current,
      finished_books: [
        ...current.finished_books,
        book,
      ].sort((a, b) => {
        const dateA = a.completed_at?.slice(0, 10) || ''
        const dateB = b.completed_at?.slice(0, 10) || ''

        if (dateA !== dateB) {
          return dateB.localeCompare(dateA)
        }

        return b.id - a.id
      }),
    }))

    setPastBookTitle('')
    setPastBookChapters('')
    setPastBookDate('')
  } catch (err) {
    setError(err.message)
  } finally {
    setPastBookSaving(false)
  }
}

  function orderTimedTasks(currentTasks) {
    const timedTasks = currentTasks
      .filter((task) => task.scheduled_time)
      .sort((a, b) =>
        a.scheduled_time.localeCompare(b.scheduled_time)
      )

    let timedIndex = 0

    return currentTasks.map((task) => {
      if (!task.scheduled_time) {
        return task
      }

      return timedTasks[timedIndex++]
    })
  }

  const saveAppleCalendarSelection = async (selectedCalendarIdentifiers) => {
    try {
      const response = await fetch(
        'http://localhost:3001/api/apple-calendar/calendars/selection',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            selectedCalendarIdentifiers,
          }),
        }
      )

      if (!response.ok) {
        throw new Error('Failed to save Apple Calendar selection.')
      }

      const data = await response.json()
      setAppleCalendars(data.calendars)
    } catch (error) {
      console.error('Apple Calendar selection error:', error)
    }
  }
  
  
function calculateDropSlotIndex(event, hoveredEntry, currentSchedule) {
  const isCombinedSchedule = currentSchedule.some(
    (entry) =>
      entry.type === 'event' ||
      (entry.type === 'task' && entry.item)
  )

  let remainingSchedule
  let hoveredIndex

  if (isCombinedSchedule) {
    // Calendar: entries contain { type, item }.
    remainingSchedule = currentSchedule.filter((entry) => {
      if (entry.type === 'task' && draggedTaskId !== null) {
        return entry.item.id !== draggedTaskId
      }
      if (entry.type === 'event' && draggedAppleEventId !== null) {
        return String(entry.item.id) !== String(draggedAppleEventId)
      }
      return true
    })

    hoveredIndex = remainingSchedule.findIndex((entry) => {
      if (hoveredEntry.type === 'event') {
        return (
          entry.type === 'event' &&
          entry.item.id === hoveredEntry.item.id
        )
      }

      return (
        entry.type === 'task' &&
        entry.item.id === hoveredEntry.item.id
      )
    })
  } else {
    // Dashboard: entries are regular task objects.
    remainingSchedule = currentSchedule.filter(
      (task) => task.id !== draggedTaskId
    )

    hoveredIndex = remainingSchedule.findIndex(
      (task) => task.id === hoveredEntry.id
    )
  }

  if (hoveredIndex === -1) return null

  const rect = event.currentTarget.getBoundingClientRect()
  const isAfter =
    event.clientY >= rect.top + rect.height / 2

  return hoveredIndex + (isAfter ? 1 : 0)
}



  function getTaskInsertionIndex(scheduleIndex, currentSchedule) {
    const remainingSchedule = currentSchedule.filter(
      (entry) =>
        entry.type !== 'task' || entry.item.id !== draggedTaskId
    )

    return remainingSchedule
      .slice(0, scheduleIndex)
      .filter((entry) => entry.type === 'task').length
  }

  
function getTaskDropClass(entry, currentSchedule) {
  if (
    draggedTaskId === null ||
    dropSlotIndex === null
  ) {
    return ''
  }

  const isCombinedSchedule = currentSchedule.some(
    (item) =>
      item.type === 'event' ||
      (item.type === 'task' && item.item)
  )

  let remainingSchedule
  let entryIndex

  if (isCombinedSchedule) {
    // Calendar schedule.
    remainingSchedule = currentSchedule.filter(
      (item) =>
        item.type !== 'task' ||
        item.item.id !== draggedTaskId
    )

    entryIndex = remainingSchedule.findIndex((item) => {
      if (entry.type === 'event') {
        return (
          item.type === 'event' &&
          item.item.id === entry.item.id
        )
      }

      return (
        item.type === 'task' &&
        item.item.id === entry.item.id
      )
    })
  } else {
    // Dashboard task list.
    remainingSchedule = currentSchedule.filter(
      (task) => task.id !== draggedTaskId
    )

    entryIndex = remainingSchedule.findIndex(
      (task) => task.id === entry.id
    )
  }

  if (entryIndex === -1) return ''

  if (entryIndex === dropSlotIndex) {
    return 'drop-slot-before'
  }

  if (
    dropSlotIndex === remainingSchedule.length &&
    entryIndex === remainingSchedule.length - 1
  ) {
    return 'drop-slot-after'
  }

  return ''
}



  function getCalendarMixedDropClass(entry, currentSchedule) {
  if (
    dropSlotIndex === null ||
    (draggedTaskId === null && draggedAppleEventId === null)
  ) {
    return ''
  }

  const remaining = currentSchedule.filter((item) => {
    if (item.type === 'task' && draggedTaskId !== null) {
      return item.item.id !== draggedTaskId
    }
    if (item.type === 'event' && draggedAppleEventId !== null) {
      return String(item.item.id) !== String(draggedAppleEventId)
    }
    return true
  })

  const entryIndex = remaining.findIndex((item) =>
    item.type === entry.type &&
    String(item.item.id) === String(entry.item.id)
  )

  if (entryIndex === -1) return ''
  if (entryIndex === dropSlotIndex) return 'drop-slot-before'
  if (
    dropSlotIndex === remaining.length &&
    entryIndex === remaining.length - 1
  ) {
    return 'drop-slot-after'
  }
  return ''
}


function dropTaskAtSlot(draggedId, slotIndex, date, currentTasks) {
    const remainingTasks = currentTasks.filter(
      (task) => task.id !== draggedId
    )

    if (remainingTasks.length === 0 || slotIndex === null) return

    if (slotIndex >= remainingTasks.length) {
      const lastTask = remainingTasks[remainingTasks.length - 1]

      reorderTasks(
        draggedId,
        lastTask.id,
        'after',
        date,
        currentTasks
      )
    } else {
      reorderTasks(
        draggedId,
        remainingTasks[slotIndex].id,
        'before',
        date,
        currentTasks
      )
    }
  }

  async function reorderTasks(
    draggedId,
    targetId,
    position,
    date,
    currentTasks
  ) {
    if (!draggedId || !targetId || draggedId === targetId) {
      return
    }

    const reorderedTasks = [...currentTasks]

    const draggedIndex = reorderedTasks.findIndex(
      (task) => task.id === draggedId
    )

    if (draggedIndex === -1) {
      return
    }

    const [draggedTask] = reorderedTasks.splice(draggedIndex, 1)

    const targetIndex = reorderedTasks.findIndex(
      (task) => task.id === targetId
    )

    if (targetIndex === -1) {
      return
    }

    const insertIndex =
      position === 'after' ? targetIndex + 1 : targetIndex

    reorderedTasks.splice(insertIndex, 0, draggedTask)
    const orderedTasks = orderTimedTasks(reorderedTasks)

    if (date === today) {
      setTasks(orderedTasks)
    }

    setSelectedDayTasks((currentTasks) =>
      date === selectedDate ? orderedTasks : currentTasks
    )

    try {
      const response = await fetch('/api/daily-tasks/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          date,
          taskIds: orderedTasks.map((task) => task.id),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save task order')
      }

      const updatedTasks = await response.json()

      if (date === today) {
        setTasks(updatedTasks)
      }

      if (date === selectedDate) {
        setSelectedDayTasks(updatedTasks)
      }
    } catch (error) {
      console.error('Error reordering tasks:', error)
      setError('Could not save task order. Please try again.')

      if (date === today) {
        fetchTasks()
      }

      if (date === selectedDate) {
        fetchSelectedDayTasks()
      }
    }
  }


  
async function saveCalendarTaskOrder(orderedTasks, date) {
  // The user-controlled list order is authoritative, including for timed tasks.
  const tasksToSave = orderedTasks

  if (date === today) {
    setTasks(tasksToSave)
  }

  setSelectedDayTasks((currentTasks) =>
    date === selectedDate ? tasksToSave : currentTasks
  )

  // Preserve manual Calendar placements only for dates that still use
  // anchored schedules. Today's mixed task/event order is stored separately.
  const calendarPlacements = date === today
    ? []
    : tasksToSave
        .filter(
          (task) =>
            !task.scheduled_time &&
            (
              task.calendar_anchor_id ||
              task.task_anchor_id
            ) &&
            task.calendar_anchor_side
        )
        .map((task) => ({
          task_id: task.id,
          calendar_anchor_id: task.calendar_anchor_id ?? null,
          task_anchor_id: task.task_anchor_id ?? null,
          side: task.calendar_anchor_side,
        }))

  try {
    const response = await fetch('/api/daily-tasks/reorder', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        date,
        taskIds: tasksToSave.map((task) => task.id),
        calendarPlacements,
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to save calendar task order')
    }

    const updatedTasks = await response.json()

    if (date === today) {
      setTasks(updatedTasks)
    }

    if (date === selectedDate) {
      setSelectedDayTasks(updatedTasks)
    }
  } catch (error) {
    console.error('Error saving calendar task order:', error)
    setError('Could not save calendar task order. Please try again.')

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
          category_id: newCalendarTaskCategoryId
            ? Number(newCalendarTaskCategoryId)
            : null,
          scheduled_date: newCalendarTaskScheduledDate || null,
          scheduled_time: newCalendarTaskScheduledTime || null,
          deadline_date: newCalendarTaskDeadlineDate || null,
          deadline_time: newCalendarTaskDeadlineTime || null,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || data.message || 'Failed to add calendar task')
      }

      await response.json()

      // Re-read the saved order so the Dashboard and today's Calendar list
      // both use the database's canonical task sequence.
      const tasksResponse = await fetch(
        `/api/daily-tasks?date=${selectedDate}`
      )

      if (!tasksResponse.ok) {
        throw new Error('Failed to refresh calendar tasks')
      }

      const updatedTasks = await tasksResponse.json()
      setSelectedDayTasks(updatedTasks)

      if (selectedDate === today) {
        setTasks(updatedTasks)
      }

      setNewCalendarTask('')
      setNewCalendarTaskCategoryId('')
      setNewCalendarTaskScheduledDate('')
      setNewCalendarTaskScheduledTime('')
      setNewCalendarTaskDeadlineDate('')
      setNewCalendarTaskDeadlineTime('')
      setShowCalendarTaskScheduling(false)

      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    }
  }

  // Start editing a calendar task
  function startEditingCalendarTask(task) {
    setEditingTaskId(task.id)
    setEditedTaskTitle(task.title)
    setEditedTaskScheduledDate(task.scheduled_date || '')
    setEditedTaskScheduledTime(task.scheduled_time || '')
    setEditedTaskDeadlineDate(task.deadline_date || '')
    setEditedTaskDeadlineTime(task.deadline_time || '')
    setEditedTaskCategoryId(task.category_id || '')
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
          scheduled_date: editedTaskScheduledDate || null,
          scheduled_time: editedTaskScheduledTime || null,
          deadline_date: editedTaskDeadlineDate || null,
          deadline_time: editedTaskDeadlineTime || null,
          category_id: editedTaskCategoryId === ''
            ? null
            : Number(editedTaskCategoryId),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to edit calendar task')
      }

      const updatedTask = await response.json()

      const updatedSelectedTasks = orderTimedTasks(
        selectedDayTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )

      setSelectedDayTasks(updatedSelectedTasks)

      if (selectedDate === today) {
        setTasks(updatedSelectedTasks)
      }

      // Persist the updated chronological order.
      const reorderResponse = await fetch('/api/daily-tasks/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          date: selectedDate,
          taskIds: updatedSelectedTasks.map((task) => task.id),
        }),
      })

      if (!reorderResponse.ok) {
        throw new Error('Failed to save chronological task order')
      }

      const orderedTasks = await reorderResponse.json()

      setSelectedDayTasks(orderedTasks)

      if (selectedDate === today) {
        setTasks(orderedTasks)
      }

      setEditingTaskId(null)
      setEditedTaskTitle('')
      setEditedTaskScheduledDate('')
      setEditedTaskScheduledTime('')
      setEditedTaskDeadlineDate('')
      setEditedTaskDeadlineTime('')
      setEditedTaskCategoryId('')

      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEditingTask(task) {
    setEditingTaskId(task.id)
    setEditedTaskTitle(task.title)
    setEditedTaskScheduledDate(task.scheduled_date || '')
    setEditedTaskScheduledTime(task.scheduled_time || '')
    setEditedTaskDeadlineDate(task.deadline_date || '')
    setEditedTaskDeadlineTime(task.deadline_time || '')
    setEditedTaskCategoryId(task.category_id || '')
  }

  // Save an edited dashboard task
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
          scheduled_date: editedTaskScheduledDate || null,
          scheduled_time: editedTaskScheduledTime || null,
          deadline_date: editedTaskDeadlineDate || null,
          deadline_time: editedTaskDeadlineTime || null,
          category_id: editedTaskCategoryId === ''
            ? null
            : Number(editedTaskCategoryId),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to edit task')
      }

      const updatedTask = await response.json()

      // Fetch today's tasks in their saved database order.
      const tasksResponse = await fetch(
        `/api/daily-tasks?date=${today}`
      )

      if (!tasksResponse.ok) {
        throw new Error('Failed to refresh today\'s tasks')
      }

      const updatedTasks = await tasksResponse.json()

      setTasks(updatedTasks)

      setEditingTaskId(null)
      setEditedTaskTitle('')
      setEditedTaskScheduledDate('')
      setEditedTaskScheduledTime('')
      setEditedTaskDeadlineDate('')
      setEditedTaskDeadlineTime('')
      setEditedTaskCategoryId('')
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
        await fetchReadingTracker()
      }

      await fetchCalendarData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function toggleAppleCalendarEvent(eventId, completed) {
    try {
      const response = await fetch(
        `/api/apple-calendar/${eventId}/completion`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ completed }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Failed to update calendar event completion.'
        )
      }

      const updateEventCompletion = (events) =>
        events.map((event) =>
          event.id === eventId
            ? { ...event, completed: Number(completed) }
            : event
        )

      setAppleCalendarEvents(updateEventCompletion)
      setTodayAppleCalendarEventsState(updateEventCompletion)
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

  // Combine Kaizen tasks and Apple Calendar events for Dashboard progress.
  // Only include Apple Calendar events that overlap today on the Dashboard.
  const todayAppleCalendarEvents = todayAppleCalendarEventsState.filter((event) => {
    const dayStart = new Date(`${today}T00:00:00`)
    const dayEnd = new Date(dayStart)
    dayEnd.setDate(dayEnd.getDate() + 1)

    const eventStart = new Date(event.start_date)
    const eventEnd = new Date(event.end_date)

    return eventStart < dayEnd && eventEnd > dayStart
  })

  // Use the same interleaved order as today's Calendar page.
  const dashboardItems = todayMixedSchedule.map((entry) => ({
    ...entry.item,
    itemType: entry.type,
  }))

  // Apply completion and deadline filters.
  const filteredDashboardItems = dashboardItems.filter((item) => {
    const isCompleted = Boolean(item.completed)

    if (taskFilter === 'completed' && !isCompleted) {
      return false
    }

    if (taskFilter === 'remaining' && isCompleted) {
      return false
    }

    // Deadline filters apply only to Kaizen tasks.
    if (deadlineFilter !== 'all') {
      if (item.itemType === 'event') {
        return false
      }

      const status = getDeadlineStatus(item)

      if (status !== deadlineFilter) {
        return false
      }
    }

    return true
  })

  const completedTasks = dashboardItems.filter(
    (item) => item.completed
  ).length

  const totalTasks = dashboardItems.length

  const remainingTasks = totalTasks - completedTasks

  const greeting = new Date().getHours() < 12
    ? 'Good morning.'
    : new Date().getHours() < 18
      ? 'Good afternoon.'
      : 'Good evening.'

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

  // Weekly review: use a rolling seven-day window ending today.
  const weeklyReviewData = (() => {
    const today = new Date()
    today.setHours(12, 0, 0, 0)

    const weekDays = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() - 6 + index)

      const dateString = formatDate(date)
      const dayData = analyticsData?.daily?.find(
        (day) => day.date === dateString
      )

      return {
        date: dateString,
        dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
        totalTasks: dayData?.total_tasks ?? 0,
        completedTasks: dayData?.completed_tasks ?? 0,
      }
    })

    const totalTasks = weekDays.reduce(
      (total, day) => total + day.totalTasks, 0
    )
    const completedTasks = weekDays.reduce(
      (total, day) => total + day.completedTasks, 0
    )
    const completionRate = totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100)

    const mostProductiveDay = [...weekDays].sort(
      (a, b) => b.completedTasks - a.completedTasks
    )[0]

    return {
      weekDays,
      totalTasks,
      completedTasks,
      completionRate,
      mostProductiveDay: mostProductiveDay?.completedTasks > 0
        ? mostProductiveDay
        : null,
    }
  })()

  // Analytics chart data.
  const selectedTrendData = analyticsPeriod === 'yearly'
    ? analyticsData?.yearly ?? []
    : analyticsData?.monthly ?? []

  const maxTrendTasks = Math.max(
    1,
    ...selectedTrendData.map((period) => period.completed_tasks)
  )

  const analyticsCategories = analyticsData?.categories ?? []

  const deadlineCounts = tasks.reduce(
    (counts, task) => {
      const status = getDeadlineStatus(task)

      if (status) {
        counts[status] += 1
      }

      return counts
    },
    {
      overdue: 0,
      today: 0,
      upcoming: 0
    }
  )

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

      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-brand">
          <img
            src="/kaizen-logo.svg"
            alt="Kaizen logo"
            className="brand-icon"
          />

          <div className="brand-text">
            <h2>kaizen</h2>
          </div>

          <button
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed((current) => !current)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed
              ? <PanelLeftOpen size={18} />
              : <PanelLeftClose size={18} />}
          </button>
        </div>

        <div className="sidebar-section-label">
          WORKSPACE
        </div>

        <nav className="sidebar-nav">
          {navigationItems
            .filter((item) =>
              item.id === 'settings' || visiblePages[item.id]
            )
            .map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.id}
                className={`nav-item ${
                  activePage === item.id ? 'active' : ''
                }`}
                onClick={() => setActivePage(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-label={item.label}
              >
                <Icon className="nav-icon" size={19} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            )
          })}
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
          {activePage === 'dashboard' ? (
            <>
              <h1>{greeting}</h1>
              <p className="date">
                {formattedDate} · {dailyQuote}
              </p>
            </>
          ) : (
            <>
              <h1>{pageTitles[activePage]}</h1>
              <p className="date">
                {pageDescriptions[activePage]}
              </p>
            </>
          )}
        </div>

        {activePage === 'dashboard' && (
          <button
            className="dashboard-calendar-button"
            onClick={() => setActivePage('calendar')}
          >
            View calendar
            <ArrowUpRight size={16} />
          </button>
        )}
      </header>

      {error && (
        <div className="error-message" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="error-dismiss"
            onClick={() => setError('')}
            aria-label="Dismiss error message"
            title="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {activePage === 'dashboard' ? (
        <main className="dashboard-content">
          <div className="dashboard-layout">

            {/* LEFT COLUMN: Daily Checklist */}
            <div className="dashboard-main">
              <section className="tasks-card">
                <div className="section-header">
                  <div>
                    <p className="section-label">YOUR DAY</p>
                    <h2>Today's Checklist</h2>
                  </div>

                  <span className="task-count">{totalTasks} tasks</span>
                </div>

                <form className="task-form" onSubmit={addTask}>
                  <div className="task-form-main">
                    <input
                      className="task-form-title"
                      type="text"
                      value={newTask}
                      onChange={(event) => setNewTask(event.target.value)}
                      placeholder="What needs to get done?"
                    />

                    <select
                      value={newTaskCategoryId}
                      onChange={(event) => setNewTaskCategoryId(event.target.value)}
                      aria-label="Task category"
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="task-form-controls">
                    <button
                      type="button"
                      className={`task-schedule-toggle ${showTaskScheduling ? 'active' : ''}`}
                      onClick={() => setShowTaskScheduling((current) => !current)}
                    >
                      <span>{showTaskScheduling ? '−' : '+'}</span>
                      Schedule
                    </button>
                  </div>

                  {showTaskScheduling && (
                    <div className="task-form-scheduling">
                      <div className="task-form-schedule-group">
                        <div className="task-form-schedule-heading">
                          <strong>Task time</strong>
                          <span>When you plan to work on it</span>
                        </div>

                        <div className="task-form-date-fields">
                          <input
                            type="date"
                            value={newTaskScheduledDate}
                            onChange={(event) => setNewTaskScheduledDate(event.target.value)}
                            aria-label="Scheduled date"
                          />

                          <input
                            type="time"
                            value={newTaskScheduledTime}
                            onChange={(event) => setNewTaskScheduledTime(event.target.value)}
                            aria-label="Scheduled time"
                          />
                        </div>
                      </div>

                      <div className="task-form-schedule-group">
                        <div className="task-form-schedule-heading">
                          <strong>Deadline</strong>
                          <span>When it needs to be completed</span>
                        </div>

                        <div className="task-form-date-fields">
                          <input
                            type="date"
                            value={newTaskDeadlineDate}
                            onChange={(event) => setNewTaskDeadlineDate(event.target.value)}
                            aria-label="Deadline date"
                          />

                          <input
                            type="time"
                            value={newTaskDeadlineTime}
                            onChange={(event) => setNewTaskDeadlineTime(event.target.value)}
                            aria-label="Deadline time"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="task-form-submit">
                    <button type="submit">Add Task</button>
                  </div>

                </form>


                {loading ? (
                  <div className="loading-state" role="status" aria-live="polite">
                    <span className="loading-spinner" aria-hidden="true" />
                    <p>Loading your day...</p>
                    <span>Your checklist will appear here in a moment.</span>
                  </div>
                ) : initialLoadError ? (
                  <div className="empty-state-panel" role="alert">
                    <p>{initialLoadError}</p>
                    <button type="button" onClick={() => { setLoading(true); void fetchTasks() }}>
                      <RefreshCw size={15} /> Try again
                    </button>
                  </div>
                ) : filteredDashboardItems.length === 0 ? (
                  <p className="empty-message">
                    {dashboardItems.length === 0
                      ? 'No tasks yet. Add something to get started!'
                      : taskFilter === 'completed'
                        ? 'No completed tasks yet.'
                        : taskFilter === 'remaining'
                          ? 'All tasks are completed. Great work!'
                          : 'No tasks to display.'}
                  </p>
                ) : (
                  <div
                    className="task-list"
                    onDragOver={(event) => {
                      if (draggedTaskId === null && draggedAppleEventId === null) return

                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'move'
                      if (event.target === event.currentTarget) {
                        const firstItem = event.currentTarget.firstElementChild
                        updateDropSlot(
                          firstItem && event.clientY < firstItem.getBoundingClientRect().top
                            ? 0
                            : todayMixedSchedule.length
                        )
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault()

                      const dragPayload = event.dataTransfer.getData('text/plain')
                      const slotIndex = dropSlotIndexRef.current

                      if (dragPayload.startsWith('task:') || dragPayload.startsWith('event:')) {
                        void reorderTodayMixedSchedule(dragPayload, slotIndex)
                        clearDragState()
                        return
                      }

                      clearDragState()
                    }}
                  >
                    {filteredDashboardItems.map((item) => {
                      // Render Apple Calendar events separately from Kaizen tasks.
                      if (item.itemType === 'event') {
                        const eventStart = new Date(item.start_date)
                        const eventEnd = new Date(item.end_date)

                        return (
                          <div
                            className={`task-item apple-calendar-task ${
                              item.completed ? 'task-completed' : ''
                            } ${draggedAppleEventId === String(item.id) ? 'dragging' : ''} ${
                              getTodayMixedDropClass('event', item.id)
                            }`}
                            key={`event-${item.id}`}
                            draggable={true}
                            onDragStart={(event) => {
                              if (event.target.closest('input, button')) {
                                event.preventDefault()
                                return
                              }

                              setDraggedAppleEventId(String(item.id))
                              event.dataTransfer.effectAllowed = 'move'
                              event.dataTransfer.setData('text/plain', `event:${item.id}`)
                            }}
                            onDragEnd={clearDragState}
                            onDragOver={(event) =>
                              updateTodayMixedDropSlot(event, 'event', item.id)
                            }
                            onClick={(event) => {
                              if (event.target.closest('input, button')) {
                                return
                              }

                              toggleAppleCalendarEvent(item.id, !Boolean(item.completed))
                            }}
                          >
                            <div className="task-row">
                              <span className="drag-handle" aria-hidden="true">
                                <CalendarDays size={16} />
                              </span>

                              <div className="task-label">
                                <div className="task-title-group">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(item.completed)}
                                    onChange={(event) =>
                                      toggleAppleCalendarEvent(item.id, event.target.checked)
                                    }
                                  />

                                  <span
                                    className={`task-title ${
                                      item.completed ? 'completed' : ''
                                    }`}
                                  >
                                    {item.title}
                                  </span>

                                  <span className="calendar-event-label">
                                    Apple Calendar
                                  </span>
                                </div>

                                <div className="task-schedule">
                                  <span className="task-schedule-item">
                                    <CalendarDays size={14} />
                                    {eventStart.toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                    })}
                                  </span>

                                  <span className="task-schedule-item">
                                    <Clock3 size={14} />
                                    {item.is_all_day
                                      ? 'All day'
                                      : `${eventStart.toLocaleTimeString('en-US', {
                                          hour: 'numeric',
                                          minute: '2-digit',
                                        })} – ${eventEnd.toLocaleTimeString('en-US', {
                                          hour: 'numeric',
                                          minute: '2-digit',
                                        })}`}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      }

                      // Existing Kaizen task rendering remains unchanged.
                      const task = item

                      return (
                        <div
                          className={`task-item ${
                          task.completed ? 'task-completed' : ''
                        } ${
                          draggedTaskId === task.id ? 'dragging' : ''
                        } ${
                          getTodayMixedDropClass('task', task.id)
                        }`}
                        key={task.id}
                        draggable={editingTaskId !== task.id}
                        onClick={(event) => {
                          if (
                            editingTaskId === task.id ||
                            event.target.closest('button, input, select')
                          ) {
                            return
                          }

                          toggleTask(task.id, !task.completed)
                        }}
                        onDragStart={(event) => {
                          if (
                            event.target.closest(
                              'button, input, label, textarea, select'
                            )
                          ) {
                            event.preventDefault()
                            return
                          }

                          setDraggedTaskId(task.id)
                          event.dataTransfer.effectAllowed = 'move'
                          event.dataTransfer.setData(
                            'text/plain',
                            `task:${task.id}`
                          )
                        }}
                        onDragOver={(event) =>
                          updateTodayMixedDropSlot(event, 'task', task.id)
                        }
                        onDragEnd={() => {
                          clearDragState()
                        }}
                      >

                        <>
                          <div className="task-row">
                            <span className="drag-handle" aria-hidden="true">
                              ⠿
                            </span>
                            <div className="task-label">
                              <div className="task-title-group">
                                <input
                                  type="checkbox"
                                  checked={Boolean(task.completed)}
                                  onClick={(event) => event.stopPropagation()}
                                  onChange={(event) =>
                                    toggleTask(task.id, event.target.checked)
                                  }
                                />

                                <span className={`task-title ${task.completed ? 'completed' : ''}`}>
                                  {task.title}
                                </span>

                                <TaskCategory
                                  categoryId={task.category_id}
                                  categories={categories}
                                  onChange={(categoryId) =>
                                    updateTaskCategory(task.id, categoryId)
                                  }
                                />
                              </div>

                              {(task.scheduled_date ||
                                task.scheduled_time ||
                                task.deadline_date ||
                                task.deadline_time) && (
                                <div className="task-schedule">
                                  {task.scheduled_date && (
                                    <span className="task-schedule-item">
                                      <CalendarDays size={14} />
                                      {new Date(`${task.scheduled_date}T00:00:00`).toLocaleDateString(
                                        'en-US',
                                        { month: 'short', day: 'numeric' }
                                      )}
                                    </span>
                                  )}

                                  {task.scheduled_time && (
                                    <span className="task-schedule-item">
                                      <Clock3 size={14} />
                                      {new Date(`2000-01-01T${task.scheduled_time}`).toLocaleTimeString(
                                        'en-US',
                                        { hour: 'numeric', minute: '2-digit' }
                                      )}
                                    </span>
                                  )}

                                  {(task.deadline_date || task.deadline_time) && (() => {
                                    const deadlineStatus = getDeadlineStatus(task)

                                    return (
                                      <span
                                        className={`task-schedule-item task-deadline-item ${
                                          deadlineStatus ? `deadline-${deadlineStatus}` : ''
                                        }`}
                                      >
                                        <CalendarDays size={14} />

                                        <strong>
                                          {deadlineStatus === 'overdue'
                                            ? 'Overdue'
                                            : deadlineStatus === 'today'
                                              ? 'Due today'
                                              : deadlineStatus === 'upcoming'
                                                ? 'Upcoming'
                                                : 'Due'}
                                        </strong>

                                        {task.deadline_date &&
                                          new Date(`${task.deadline_date}T00:00:00`).toLocaleDateString(
                                            'en-US',
                                            { month: 'short', day: 'numeric' }
                                          )}

                                        {task.deadline_time &&
                                          ` · ${new Date(`2000-01-01T${task.deadline_time}`).toLocaleTimeString(
                                            'en-US',
                                            { hour: 'numeric', minute: '2-digit' }
                                          )}`}
                                      </span>
                                    )
                                  })()}
                                </div>
                              )}
                            </div>

                            <div className="task-actions">
                              {(() => {
                                const nextBook = getNextChapterBook(task, tasks)

                                return nextBook && (
                                  <button
                                    className="add-chapter-button"
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      addNextChapter(nextBook.id)
                                    }}
                                    disabled={addingNextChapter}
                                  >
                                    {addingNextChapter ? 'Adding...' : 'Add Next Chapter'}
                                  </button>
                                )
                              })()}

                              <button
                                className="delete-button"
                                onClick={() => deleteTask(task.id)}
                                aria-label="Delete task"
                              >
                                <Trash2 />
                              </button>

                              <details
                                className="task-menu"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <summary
                                  className="task-menu-trigger"
                                  aria-label={`More options for ${task.title}`}
                                  onClick={(event) => event.stopPropagation()}
                                >
                                  <span>⋯</span>
                                </summary>

                                <div className="task-menu-dropdown">
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      startEditingTask(task)
                                      event.currentTarget.closest('details')?.removeAttribute('open')
                                    }}
                                  >
                                    Edit Task
                                  </button>

                                  <button
                                    type="button"
                                    className="task-menu-delete"
                                    onClick={() => deleteTask(task.id)}
                                  >
                                    Delete Task
                                  </button>
                                </div>
                              </details>
                            </div>
                          </div>

                          {editingTaskId === task.id && (
                            <div className="task-edit-panel">

                              {/* Task title */}
                              <div className="task-edit-fields">
                                <input
                                  type="text"
                                  value={editedTaskTitle}
                                  onChange={(event) =>
                                    setEditedTaskTitle(event.target.value)
                                  }
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                      event.preventDefault()
                                      saveEditedTask(task.id)
                                    }

                                    if (event.key === 'Escape') {
                                      setEditingTaskId(null)
                                      setEditedTaskTitle('')
                                      setEditedTaskCategoryId('')
                                      setEditedTaskScheduledDate('')
                                      setEditedTaskScheduledTime('')
                                      setEditedTaskDeadlineDate('')
                                      setEditedTaskDeadlineTime('')
                                    }
                                  }}
                                  autoFocus
                                  placeholder="Task title"
                                />
                              </div>

                              {/* Task category */}
                              <div className="task-edit-fields">
                                <label htmlFor={`edit-category-${task.id}`}>Category</label>

                                <select
                                  id={`edit-category-${task.id}`}
                                  value={editedTaskCategoryId}
                                  onChange={(event) =>
                                    setEditedTaskCategoryId(event.target.value)
                                  }
                                >
                                  <option value="">Uncategorized</option>

                                  {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                      {category.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Scheduling and deadline fields */}
                              <div className="task-form-scheduling task-edit-scheduling">

                                {/* Task time */}
                                <div className="task-form-schedule-group">
                                  <div className="task-form-schedule-heading">
                                    <strong>Task time</strong>
                                    <span>When you plan to work on it</span>
                                  </div>

                                  <div className="task-form-date-fields">
                                    <input
                                      type="date"
                                      value={editedTaskScheduledDate}
                                      onChange={(event) =>
                                        setEditedTaskScheduledDate(event.target.value)
                                      }
                                      aria-label="Scheduled date"
                                    />

                                    <input
                                      type="time"
                                      value={editedTaskScheduledTime}
                                      onChange={(event) =>
                                        setEditedTaskScheduledTime(event.target.value)
                                      }
                                      aria-label="Scheduled time"
                                    />
                                  </div>
                                </div>

                                {/* Deadline */}
                                <div className="task-form-schedule-group">
                                  <div className="task-form-schedule-heading">
                                    <strong>Deadline</strong>
                                    <span>When it needs to be completed</span>
                                  </div>

                                  <div className="task-form-date-fields">
                                    <input
                                      type="date"
                                      value={editedTaskDeadlineDate}
                                      onChange={(event) =>
                                        setEditedTaskDeadlineDate(event.target.value)
                                      }
                                      aria-label="Deadline date"
                                    />

                                    <input
                                      type="time"
                                      value={editedTaskDeadlineTime}
                                      onChange={(event) =>
                                        setEditedTaskDeadlineTime(event.target.value)
                                      }
                                      aria-label="Deadline time"
                                    />
                                  </div>
                                </div>

                              </div>

                              {/* Actions */}
                              <div className="task-edit-actions">
                                <button
                                  type="button"
                                  onClick={() => saveEditedTask(task.id)}
                                >
                                  Save Changes
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTaskId(null)
                                    setEditedTaskTitle('')
                                    setEditedTaskCategoryId('')
                                    setEditedTaskScheduledDate('')
                                    setEditedTaskScheduledTime('')
                                    setEditedTaskDeadlineDate('')
                                    setEditedTaskDeadlineTime('')
                                  }}
                                >
                                  Cancel
                                </button>
                              </div>

                            </div>
                          )}
                        </>
                      </div>
                      )
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN: Progress and Statistics */}
            <aside className="dashboard-sidebar">

              <section className="dashboard-overview">
                <div className="overview-top">
                  <div>
                    <div className="overview-title">
                      <Sparkles size={16} />
                      <p className="section-label">DAILY OVERVIEW</p>
                    </div>

                    <h2>
                      {totalTasks === 0
                        ? 'Ready when you are.'
                        : completionPercentage === 100
                          ? 'All done. Great work!'
                          : completionPercentage >= 80
                            ? 'Almost there. Keep it going!'
                            : completionPercentage >= 50
                              ? "You're making great progress."
                              : completionPercentage > 0
                                ? 'Keep building momentum.'
                                : "A fresh start. Let's make today count."}
                    </h2>

                    <p className="overview-subtitle">
                      {totalTasks === 0
                        ? 'Add your first task and start making progress.'
                        : `${completedTasks} of ${totalTasks} tasks completed today.`}
                    </p>
                  </div>

                  <div
                    className="overview-progress-ring"
                    style={{
                      '--progress': `${completionPercentage}%`,
                    }}
                  >
                    <div className="overview-progress-ring-inner">
                      <strong>{completionPercentage}%</strong>
                      <span>complete</span>
                    </div>
                  </div>
                </div>

                <div className="overview-progress-track">
                  <div
                    className="overview-progress-fill"
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>

                <div className="overview-footer">
                  <span>
                    {totalTasks === 0
                      ? 'Your day starts here'
                      : `${remainingTasks} ${
                          remainingTasks === 1 ? 'task' : 'tasks'
                        } remaining`}
                  </span>

                  <span>{completionPercentage}% complete</span>
                </div>

                
                <div className="overview-mini-stats">
                  <button
                    type="button"
                    className={`overview-mini-stat ${taskFilter === 'completed' ? 'active' : ''}`}
                    onClick={() =>
                      setTaskFilter(taskFilter === 'completed' ? 'all' : 'completed')
                    }
                    aria-pressed={taskFilter === 'completed'}
                  >
                    <CheckCircle2 size={17} />
                    <strong>{completedTasks}</strong>
                    <span>Completed</span>
                  </button>

                  <button
                    type="button"
                    className={`overview-mini-stat ${taskFilter === 'remaining' ? 'active' : ''}`}
                    onClick={() =>
                      setTaskFilter(taskFilter === 'remaining' ? 'all' : 'remaining')
                    }
                    aria-pressed={taskFilter === 'remaining'}
                  >
                    <Clock3 size={17} />
                    <strong>{remainingTasks}</strong>
                    <span>Remaining</span>
                  </button>

                  <button
                    type="button"
                    className={`overview-mini-stat ${taskFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setTaskFilter('all')}
                    aria-pressed={taskFilter === 'all'}
                  >
                    <ListChecks size={17} />
                    <strong>{totalTasks}</strong>
                    <span>Total tasks</span>
                  </button>
                </div>

              </section>

              <section className="dashboard-deadlines">
                <div className="section-header">
                  <div>
                    <div className="overview-title">
                      <Clock3 size={16} />
                      <p className="section-label">DEADLINE OVERVIEW</p>
                    </div>

                    <h2>Stay on track</h2>
                  </div>

                  {deadlineFilter !== 'all' && (
                    <button
                      type="button"
                      className="clear-deadline-filter"
                      onClick={() => setDeadlineFilter('all')}
                    >
                      Clear filter
                    </button>
                  )}
                </div>



                <div className="deadline-overview-grid">
                  <button
                    type="button"
                    className={`deadline-overview-card overdue ${
                      deadlineFilter === 'overdue' ? 'active' : ''
                    }`}
                    onClick={() =>
                      setDeadlineFilter(
                        deadlineFilter === 'overdue' ? 'all' : 'overdue'
                      )
                    }
                    aria-pressed={deadlineFilter === 'overdue'}
                  >
                    <strong>{deadlineCounts.overdue}</strong>
                    <span>Overdue</span>
                  </button>

                  <button
                    type="button"
                    className={`deadline-overview-card due-today ${
                      deadlineFilter === 'today' ? 'active' : ''
                    }`}
                    onClick={() =>
                      setDeadlineFilter(
                        deadlineFilter === 'today' ? 'all' : 'today'
                      )
                    }
                    aria-pressed={deadlineFilter === 'today'}
                  >
                    <strong>{deadlineCounts.today}</strong>
                    <span>Due today</span>
                  </button>

                  <button
                    type="button"
                    className={`deadline-overview-card upcoming ${
                      deadlineFilter === 'upcoming' ? 'active' : ''
                    }`}
                    onClick={() =>
                      setDeadlineFilter(
                        deadlineFilter === 'upcoming' ? 'all' : 'upcoming'
                      )
                    }
                    aria-pressed={deadlineFilter === 'upcoming'}
                  >
                    <strong>{deadlineCounts.upcoming}</strong>
                    <span>Next 7 days</span>
                  </button>
                </div>
              </section>

            </aside>
          </div>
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
                  className="calendar-sync-button"
                  onClick={syncAppleCalendar}
                  disabled={syncingAppleCalendar}
                >
                  <RefreshCw
                    size={14}
                    className={syncingAppleCalendar ? 'spinning' : ''}
                  />
                  {syncingAppleCalendar ? 'Syncing...' : 'Sync Calendar'}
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

                    // Include Apple Calendar events that overlap this calendar day.
                    const dayStart = new Date(`${dateString}T00:00:00`)
                    const dayEnd = new Date(dayStart)
                    dayEnd.setDate(dayEnd.getDate() + 1)

                    const dayAppleEvents = appleCalendarEvents.filter((event) => {
                      const eventStart = new Date(event.start_date)
                      const eventEnd = new Date(event.end_date)

                      return eventStart < dayEnd && eventEnd > dayStart
                    })

                    const dayCompletedAppleEvents = dayAppleEvents.filter(
                      (event) => Boolean(event.completed)
                    ).length
                    const dayCompletedTasks =
                      (summary?.completed_tasks ?? 0) + dayCompletedAppleEvents
                    const dayTotalTasks = (summary?.total_tasks ?? 0) + dayAppleEvents.length

                    const isSelected = dateString === selectedDate
                    const isToday = dateString === getToday()
                    const deadlineStatus = summary?.deadline_status || null

                    const dayStatus = summary
                      ? summary.deadline_status === 'overdue'
                        ? 'overdue'
                        : summary.deadline_status === 'today'
                          ? 'due-today'
                          : summary.deadline_status === 'upcoming'
                            ? 'upcoming'
                            : ''
                      : ''

                    return (
                      <button
                        className={`calendar-day ${
                          isSelected ? 'selected' : ''
                        } ${isToday ? 'today' : ''} ${
                          dayStatus ? `day-${dayStatus}` : ''
                        }`}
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
                              {dayTotalTasks > 0
                                ? `${dayCompletedTasks} / ${dayTotalTasks} completed`
                                : 'No tasks'}
                            </span>

                            {summary && (
                              <div className="calendar-mini-progress">
                                <div
                                  style={{
                                    width: `${
                                      dayTotalTasks === 0
                                        ? 0
                                        : (dayCompletedTasks / dayTotalTasks) * 100
                                    }%`,
                                  }}
                                />
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                          {dayTotalTasks > 0 && (
                            <>
                              <span className="calendar-task-indicator">
                                {dayCompletedTasks}/{dayTotalTasks} done
                              </span>

                              <div className="calendar-mini-progress">
                                <div
                                  style={{
                                    width: `${
                                      dayTotalTasks === 0
                                        ? 0
                                        : (dayCompletedTasks / dayTotalTasks) * 100
                                    }%`,
                                  }}
                                />
                              </div>
                            </>
                          )}
                        </>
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
                {selectedDayTasksForDisplay.filter((task) => task.completed).length +
                  selectedDayAppleEvents.filter((event) => Boolean(event.completed)).length}
                {' / '}
                {selectedDayTasksForDisplay.length + selectedDayAppleEvents.length} completed
              </span>
            </div>

            {/* Progress bar */}
            <div className="calendar-selected-progress">
              <div
                style={{
                  width: `${
                    selectedDayTasksForDisplay.length + selectedDayAppleEvents.length === 0
                      ? 0
                      : (
                          (
                            selectedDayTasksForDisplay.filter((task) => task.completed).length +
                            selectedDayAppleEvents.filter((event) => Boolean(event.completed)).length
                          ) /
                          (selectedDayTasksForDisplay.length + selectedDayAppleEvents.length)
                        ) * 100
                  }%`,
                }}
              />
            </div>

            {/* Add task form */}
            <form className="task-form calendar-task-form" onSubmit={addCalendarTask}>
              {/* Task title and category */}
              <div className="task-form-main">
                <input
                  className="task-form-title"
                  type="text"
                  value={newCalendarTask}
                  onChange={(event) => setNewCalendarTask(event.target.value)}
                  placeholder="Add a task for this day..."
                />

                <select
                  value={newCalendarTaskCategoryId}
                  onChange={(event) =>
                    setNewCalendarTaskCategoryId(event.target.value)
                  }
                  aria-label="Task category"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Schedule toggle */}
              <div className="task-form-controls calendar-task-form-controls">
                <button
                  type="button"
                  className={`task-schedule-toggle ${
                    showCalendarTaskScheduling ? 'active' : ''
                  }`}
                  onClick={() =>
                    setShowCalendarTaskScheduling((current) => !current)
                  }
                >
                  <span>{showCalendarTaskScheduling ? '−' : '+'}</span>
                  Schedule
                </button>
              </div>

              {/* Expandable scheduling fields */}
              {showCalendarTaskScheduling && (
                <div className="task-form-scheduling calendar-edit-scheduling">

                  {/* Task time */}
                  <div className="task-form-schedule-group">
                    <div className="task-form-schedule-heading">
                      <strong>Task time</strong>
                      <span>When you plan to work on it</span>
                    </div>

                    <div className="task-form-date-fields">
                      <input
                        type="date"
                        value={newCalendarTaskScheduledDate}
                        onChange={(event) =>
                          setNewCalendarTaskScheduledDate(event.target.value)
                        }
                        aria-label="Scheduled date"
                      />

                      <input
                        type="time"
                        value={newCalendarTaskScheduledTime}
                        onChange={(event) =>
                          setNewCalendarTaskScheduledTime(event.target.value)
                        }
                        aria-label="Scheduled time"
                      />
                    </div>
                  </div>

                  {/* Deadline */}
                  <div className="task-form-schedule-group">
                    <div className="task-form-schedule-heading">
                      <strong>Deadline</strong>
                      <span>When it needs to be completed</span>
                    </div>

                    <div className="task-form-date-fields">
                      <input
                        type="date"
                        value={newCalendarTaskDeadlineDate}
                        onChange={(event) =>
                          setNewCalendarTaskDeadlineDate(event.target.value)
                        }
                        aria-label="Deadline date"
                      />

                      <input
                        type="time"
                        value={newCalendarTaskDeadlineTime}
                        onChange={(event) =>
                          setNewCalendarTaskDeadlineTime(event.target.value)
                        }
                        aria-label="Deadline time"
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* Add Task button */}
              <div className="task-form-submit">
                <button type="submit">Add Task</button>
              </div>
            </form>

            {/* Task list */}
            {selectedDayLoading ? (
              <p className="empty-message">Loading tasks...</p>
            ) : selectedDayScheduleWithUnanchored.length === 0 ? (
              <p className="empty-message">
                No tasks for this day. Add something to get started!
              </p>
            ) : (
            <div
              className="task-list"
              onDragOver={(event) => {
                if (draggedTaskId === null && draggedAppleEventId === null) return

                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'

                // When the pointer is over the visual gap (rather than an
                // item), choose the nearest insertion boundary. Do not treat
                // every gap as the end of the list: that caused the slot to
                // jump between the hovered position and the bottom.
                const children = Array.from(event.currentTarget.children)
                let insertionIndex = children.length
                for (let index = 0; index < children.length; index += 1) {
                  const rect = children[index].getBoundingClientRect()
                  if (event.clientY < rect.top + rect.height / 2) {
                    insertionIndex = index
                    break
                  }
                }
                updateDropSlot(insertionIndex)
              }}
              
              onDrop={(event) => {
                event.preventDefault()
                const dragPayload = event.dataTransfer.getData('text/plain')
                const insertionIndex = dropSlotIndexRef.current

                if (dragPayload.startsWith('task:') || dragPayload.startsWith('event:')) {
                  if (isSelectedDateToday) {
                    void reorderTodayMixedSchedule(dragPayload, insertionIndex)
                  } else {
                    void reorderSelectedDayMixedSchedule(dragPayload, insertionIndex)
                  }
                }

                clearDragState()
              }}
            >              
            {selectedDayScheduleWithUnanchored.map((entry) => {
              
            
            if (entry.type === 'event') {
              const calendarEvent = entry.item
              const eventStart = new Date(calendarEvent.start_date)
              const eventEnd = new Date(calendarEvent.end_date)

              const eventTime = calendarEvent.is_all_day
                ? 'All day'
                : `${eventStart.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })} – ${eventEnd.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}`

              return (
                <div
                  className={`task-item apple-calendar-task ${
                    calendarEvent.completed ? 'task-completed' : ''
                  } ${
                    isSelectedDateToday
                      ? getTodayMixedDropClass('event', calendarEvent.id)
                      : getCalendarMixedDropClass(entry, selectedDayScheduleWithUnanchored)
                  }`}
                  key={`event-${calendarEvent.id}`}
                  draggable
                  onDragStart={(event) => {
                    if (event.target.closest('input, button')) {
                      event.preventDefault()
                      return
                    }

                    setDraggedAppleEventId(String(calendarEvent.id))
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', `event:${calendarEvent.id}`)
                  }}
                  onDragEnd={clearDragState}
                  onClick={(event) => {
                    if (event.target.closest('input, button')) {
                      return
                    }

                    toggleAppleCalendarEvent(
                      calendarEvent.id,
                      !Boolean(calendarEvent.completed)
                    )
                  }}
                  onDragOver={(event) => {
                    if (isSelectedDateToday) {
                      updateTodayMixedDropSlot(event, 'event', calendarEvent.id)
                    } else if (
                      draggedTaskId !== null ||
                      draggedAppleEventId !== null
                    ) {
                      if (String(calendarEvent.id) === String(draggedAppleEventId)) return
                      event.preventDefault()
                      const slotIndex = calculateDropSlotIndex(
                        event,
                        entry,
                        selectedDayScheduleWithUnanchored
                      )
                      updateDropSlot(slotIndex)
                    }
                  }}
                >
                  <div className="task-row">
                    <span className="drag-handle" aria-hidden="true">
                      <CalendarDays size={16} />
                    </span>

                    <div className="task-label">
                      <div className="task-title-group">
                        <input
                          type="checkbox"
                          checked={Boolean(calendarEvent.completed)}
                          onChange={(event) =>
                            toggleAppleCalendarEvent(
                              calendarEvent.id,
                              event.target.checked
                            )
                          }
                        />

                        <span
                          className={`task-title ${
                            calendarEvent.completed ? 'completed' : ''
                          }`}
                        >
                          {calendarEvent.title}
                        </span>
                        <span className="calendar-event-label">
                          Apple Calendar
                        </span>
                      </div>

                      <div className="apple-calendar-details">
                        <span className="apple-calendar-time">
                          <CalendarDays size={13} />
                          {eventStart.toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        <span className="apple-calendar-time">
                          <Clock3 size={13} />
                          {eventTime}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            }

              const task = entry.item

              return (
              <div
                className={`task-item ${
                  task.completed ? 'task-completed' : ''
                } ${
                  draggedTaskId === task.id ? 'dragging' : ''
                } ${
                  isSelectedDateToday
                    ? getTodayMixedDropClass('task', task.id)
                    : getCalendarMixedDropClass(entry, selectedDayScheduleWithUnanchored)
                }`}
                key={task.id}
                draggable={editingTaskId !== task.id}
                onClick={(event) => {
                  if (
                    editingTaskId === task.id ||
                    event.target.closest('button, input')
                  ) {
                    return
                  }

                  toggleCalendarTask(task.id, !task.completed)
                }}
                onDragStart={(event) => {
                  if (
                    event.target.closest(
                      'button, input, label, textarea, select, summary, .task-menu'
                    )
                  ) {
                    event.preventDefault()
                    return
                  }

                  setDraggedTaskId(task.id)
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', `task:${task.id}`)
                }}
                onDragOver={(event) => {
                  if (isSelectedDateToday) {
                    updateTodayMixedDropSlot(event, 'task', task.id)
                    return
                  }

                  if (task.id === draggedTaskId) return
                  event.preventDefault()
                  const slotIndex = calculateDropSlotIndex(
                    event,
                    entry,
                    selectedDayScheduleWithUnanchored
                  )
                  updateDropSlot(slotIndex)
                }}
                onDragEnd={() => {
                  clearDragState()
                }}
              >
                <div className="task-row">
                  <span className="drag-handle" aria-hidden="true">
                    ⠿
                  </span>

                  <div className="task-label">
                    <div className="task-title-group">
                      <input
                        type="checkbox"
                        checked={Boolean(task.completed)}
                        onClick={(event) => event.stopPropagation()}
                        onChange={(event) =>
                          toggleCalendarTask(task.id, event.target.checked)
                        }
                      />

                      <span className={`task-title ${task.completed ? 'completed' : ''}`}>
                        {task.title}
                      </span>

                      <TaskCategory
                        categoryId={task.category_id}
                        categories={categories}
                        onChange={(categoryId) =>
                          updateTaskCategory(task.id, categoryId)
                        }
                      />
                    </div>

                    {(task.scheduled_date ||
                      task.scheduled_time ||
                      task.deadline_date ||
                      task.deadline_time) && (
                      <div className="task-schedule">
                        {task.scheduled_date && (
                          <span className="task-schedule-item">
                            <CalendarDays size={13} strokeWidth={1.8} />
                            {new Date(`${task.scheduled_date}T00:00:00`).toLocaleDateString(
                              'en-US',
                              { month: 'short', day: 'numeric' }
                            )}
                          </span>
                        )}

                        {task.scheduled_time && (
                          <span className="task-schedule-item">
                            <Clock3 size={13} strokeWidth={1.8} />
                            {new Date(`2000-01-01T${task.scheduled_time}`).toLocaleTimeString(
                              'en-US',
                              { hour: 'numeric', minute: '2-digit' }
                            )}
                          </span>
                        )}

                        {(task.deadline_date || task.deadline_time) && (() => {
                          const deadlineStatus = getDeadlineStatus(task)

                          return (
                            <span
                              className={`task-schedule-item task-deadline-item ${
                                deadlineStatus ? `deadline-${deadlineStatus}` : ''
                              }`}
                            >
                              <CalendarDays size={13} strokeWidth={1.8} />

                              <strong>
                                {deadlineStatus === 'overdue'
                                  ? 'Overdue'
                                  : deadlineStatus === 'today'
                                    ? 'Due today'
                                    : deadlineStatus === 'upcoming'
                                      ? 'Upcoming'
                                      : 'Due'}
                              </strong>

                              {task.deadline_date &&
                                new Date(`${task.deadline_date}T00:00:00`).toLocaleDateString(
                                  'en-US',
                                  { month: 'short', day: 'numeric' }
                                )}

                              {task.deadline_time &&
                                ` · ${new Date(`2000-01-01T${task.deadline_time}`).toLocaleTimeString(
                                  'en-US',
                                  { hour: 'numeric', minute: '2-digit' }
                                )}`}
                            </span>
                          )
                        })()}
                      </div>
                    )}
                  </div>

                  <div className="task-actions">
                    {selectedDate === today && (() => {
                      const nextBook = getNextChapterBook(task, selectedDayTasksForDisplay)

                      return nextBook && (
                        <button
                          className="add-chapter-button"
                          onClick={(event) => {
                            event.stopPropagation()
                            addNextChapter(nextBook.id)
                          }}
                          disabled={addingNextChapter}
                        >
                          {addingNextChapter ? 'Adding...' : 'Add Next Chapter'}
                        </button>
                      )
                    })()}

                    <details
                      className="task-menu"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <summary
                        className="task-menu-trigger"
                        aria-label={`More options for ${task.title}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <span>⋯</span>
                      </summary>

                      <div className="task-menu-dropdown">
                        <button
                          type="button"
                          onClick={(event) => {
                            startEditingCalendarTask(task)
                            event.currentTarget.closest('details')?.removeAttribute('open')
                          }}
                        >
                          Edit Task
                        </button>

                        <button
                          type="button"
                          className="task-menu-delete"
                          onClick={() => {
                            const confirmed = window.confirm(
                              `Are you sure you want to delete "${task.title}"?`
                            )

                            if (confirmed) {
                              deleteCalendarTask(task.id)
                            }
                          }}
                        >
                          Delete Task
                        </button>
                      </div>
                    </details>
                  </div>
                </div>

                {editingTaskId === task.id && (
                  <div className="task-edit-panel">

                    {/* Task title */}
                    <div className="task-edit-fields">
                      <input
                        type="text"
                        value={editedTaskTitle}
                        onChange={(event) =>
                          setEditedTaskTitle(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            saveEditedCalendarTask(task.id)
                          }

                          if (event.key === 'Escape') {
                            setEditingTaskId(null)
                            setEditedTaskTitle('')
                            setEditedTaskScheduledDate('')
                            setEditedTaskScheduledTime('')
                            setEditedTaskDeadlineDate('')
                            setEditedTaskDeadlineTime('')
                            setEditedTaskCategoryId('')
                          }
                        }}
                        autoFocus
                        placeholder="Task title"
                      />
                    </div>

                    {/* Task category */}
                    <div className="task-edit-fields">
                      <label htmlFor={`calendar-edit-category-${task.id}`}>
                        Category
                      </label>

                      <select
                        id={`calendar-edit-category-${task.id}`}
                        value={editedTaskCategoryId}
                        onChange={(event) =>
                          setEditedTaskCategoryId(event.target.value)
                        }
                      >
                        <option value="">Uncategorized</option>

                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Scheduling and deadline fields */}
                    <div className="task-form-scheduling task-edit-scheduling calendar-edit-scheduling">

                      {/* Task time */}
                      <div className="task-form-schedule-group">
                        <div className="task-form-schedule-heading">
                          <strong>Task time</strong>
                          <span>When you plan to work on it</span>
                        </div>

                        <div className="task-form-date-fields">
                          <input
                            type="date"
                            value={editedTaskScheduledDate}
                            onChange={(event) =>
                              setEditedTaskScheduledDate(event.target.value)
                            }
                            aria-label="Scheduled date"
                          />

                          <input
                            type="time"
                            value={editedTaskScheduledTime}
                            onChange={(event) =>
                              setEditedTaskScheduledTime(event.target.value)
                            }
                            aria-label="Scheduled time"
                          />
                        </div>
                      </div>

                      {/* Deadline */}
                      <div className="task-form-schedule-group">
                        <div className="task-form-schedule-heading">
                          <strong>Deadline</strong>
                          <span>When it needs to be completed</span>
                        </div>

                        <div className="task-form-date-fields">
                          <input
                            type="date"
                            value={editedTaskDeadlineDate}
                            onChange={(event) =>
                              setEditedTaskDeadlineDate(event.target.value)
                            }
                            aria-label="Deadline date"
                          />

                          <input
                            type="time"
                            value={editedTaskDeadlineTime}
                            onChange={(event) =>
                              setEditedTaskDeadlineTime(event.target.value)
                            }
                            aria-label="Deadline time"
                          />
                        </div>
                      </div>

                    </div>

                    {/* Actions */}
                    <div className="task-edit-actions">
                      <button
                        type="button"
                        onClick={() => saveEditedCalendarTask(task.id)}
                      >
                        Save Changes
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(null)
                          setEditedTaskTitle('')
                          setEditedTaskCategoryId('')
                          setEditedTaskScheduledDate('')
                          setEditedTaskScheduledTime('')
                          setEditedTaskDeadlineDate('')
                          setEditedTaskDeadlineTime('')
                        }}
                      >
                        Cancel
                      </button>
                    </div>

                  </div>
                )}
              </div>
            )
          })}

            </div>

            )}

          </section>

        </main>
      
        ) : activePage === 'tasks' ? (
          <main className="tasks-page">
            <div className="tasks-management-layout">
              {/* Left column: Recurring tasks */}
              <div className="tasks-left-column">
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

                    <span className="task-count">
                      {defaultTasks.filter((task) => task.active).length} active
                      {' · '}
                      {defaultTasks.filter((task) => !task.active).length} paused
                    </span>
                  </div>

                  <form className="task-form" onSubmit={addDefaultTask}>
                    <input
                      type="text"
                      value={newDefaultTask}
                      onChange={(event) => setNewDefaultTask(event.target.value)}
                      placeholder="Add a recurring task..."
                    />

                    <select
                      value={newDefaultTaskCategoryId}
                      onChange={(event) =>
                        setNewDefaultTaskCategoryId(event.target.value)
                      }
                      aria-label="Recurring task category"
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>

                    <button type="submit">Add Task</button>
                  </form>

                  {defaultTasks.length === 0 ? (
                    <p className="empty-message">
                      No recurring tasks yet. Add one to get started!
                    </p>
                  ) : (
                    <div
                      className="task-list recurring-task-list"
                      onDragOver={(event) => {
                        if (draggedDefaultTaskId === null) return
                        event.preventDefault()
                        event.dataTransfer.dropEffect = 'move'

                        const rows = Array.from(
                          event.currentTarget.querySelectorAll('.task-item')
                        ).filter((row) => !row.classList.contains('dragging'))
                        if (rows.length === 0) {
                          setDefaultDropSlotIndex(0)
                          return
                        }

                        let slot = rows.length
                        for (let index = 0; index < rows.length; index += 1) {
                          const rect = rows[index].getBoundingClientRect()
                          if (event.clientY < rect.top + rect.height / 2) {
                            slot = index
                            break
                          }
                        }
                        setDefaultDropSlotIndex(slot)
                      }}
                      onDrop={(event) => {
                        if (draggedDefaultTaskId === null) return
                        event.preventDefault()
                        event.stopPropagation()
                        const slot = defaultDropSlotIndex
                        const draggedId = draggedDefaultTaskId
                        void reorderDefaultTasks(draggedId, slot)
                      }}
                    >
                      {defaultTasks.map((task) => (
                        <div
                          className={`task-item ${task.active ? '' : 'task-paused'} ${draggedDefaultTaskId === task.id ? 'dragging' : ''} ${getDefaultTaskDropClass(task)}`}
                          key={task.id}
                          draggable={editingDefaultTaskId !== task.id}
                          onDragStart={(event) => {
                            setDraggedDefaultTaskId(task.id)
                            setDefaultDropSlotIndex(null)
                            event.dataTransfer.effectAllowed = 'move'
                            event.dataTransfer.setData('text/plain', String(task.id))
                          }}
                          onDragOver={(event) => {
                            if (draggedDefaultTaskId === null || draggedDefaultTaskId === task.id) return
                            event.preventDefault()
                            event.dataTransfer.dropEffect = 'move'
                            const rect = event.currentTarget.getBoundingClientRect()
                            const remainingIndex = defaultTasks
                              .filter((item) => item.id !== draggedDefaultTaskId)
                              .findIndex((item) => item.id === task.id)
                            if (remainingIndex !== -1) {
                              setDefaultDropSlotIndex(
                                remainingIndex + (event.clientY >= rect.top + rect.height / 2 ? 1 : 0)
                              )
                            }
                          }}
                          onDragEnd={() => {
                            setDraggedDefaultTaskId(null)
                            setDefaultDropSlotIndex(null)
                          }}
                        >
                          {editingDefaultTaskId === task.id ? (
                            <div className="recurring-task-edit">
                              <input
                                type="text"
                                value={editedDefaultTaskTitle}
                                onChange={(event) =>
                                  setEditedDefaultTaskTitle(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter') {
                                    saveDefaultTaskEdit(task.id)
                                  }

                                  if (event.key === 'Escape') {
                                    cancelEditingDefaultTask()
                                  }
                                }}
                                autoFocus
                              />

                              <button
                                type="button"
                                className="recurring-save-button"
                                onClick={() => saveDefaultTaskEdit(task.id)}
                              >
                                Save
                              </button>

                              <button
                                type="button"
                                className="recurring-cancel-button"
                                onClick={cancelEditingDefaultTask}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="recurring-task-title">
                                <span className="drag-handle"
                                      title="Drag to reorder"
                                      aria-hidden="true" 
                                >
                                  <GripVertical size={16} />
                                </span>
                                <span>{task.title}</span>

                                <TaskCategory
                                  categoryId={task.category_id}
                                  categories={categories}
                                  onChange={(categoryId) =>
                                    updateDefaultTaskCategory(task.id, categoryId)
                                  }
                                />
                              </div>

                              <div className="recurring-task-actions">
                                <button
                                  type="button"
                                  className="recurring-edit-button"
                                  onClick={() => startEditingDefaultTask(task)}
                                  aria-label={`Edit ${task.title}`}
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  className="recurring-toggle-button"
                                  onClick={() =>
                                    toggleDefaultTask(task.id, !task.active)
                                  }
                                  aria-label={`${task.active ? 'Pause' : 'Resume'} ${task.title}`}
                                >
                                  {task.active ? 'Pause' : 'Resume'}
                                </button>

                                <button
                                  type="button"
                                  className="delete-button"
                                  onClick={() => deleteDefaultTask(task.id)}
                                  aria-label={`Remove recurring task ${task.title}`}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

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
              </div>

              {/* Right column: Task categories */}
              <section className="category-management-card">
                <div className="section-header">
                  <div>
                    <p className="section-label">ORGANIZATION</p>
                    <h2>Task Categories</h2>
                    <p className="description">
                      Organize your tasks by class, project, or area of focus.
                    </p>
                  </div>

                  <span className="task-count">
                    {categories.length} categories
                  </span>
                </div>

                {/* Existing categories */}
                <div className="category-management-list">
                  <h3>Current Categories</h3>

                  <div className="category-list">
                    {categories.length === 0 ? (
                      <div className="category-empty-state">
                        <Folder size={25} />
                        <p>No categories yet</p>
                        <span>Create a category to organize your tasks.</span>
                      </div>
                    ) : (
                      categories.map((category) => (
                        <div className="category-item" key={category.id}>
                          {editingCategoryId === category.id ? (
                            <div className="category-edit-form">
                              <input
                                type="text"
                                value={editedCategoryName}
                                onChange={(event) =>
                                  setEditedCategoryName(event.target.value)
                                }
                                maxLength={40}
                              />

                              <div className="category-form-options">
                                <CategoryIconPicker
                                  value={editedCategoryIcon}
                                  onChange={setEditedCategoryIcon}
                                />

                                <input
                                  type="color"
                                  value={editedCategoryColor}
                                  onChange={(event) =>
                                    setEditedCategoryColor(event.target.value)
                                  }
                                  aria-label="Edit category color"
                                />
                              </div>

                              <div className="category-edit-actions">
                                <button
                                  type="button"
                                  className="recurring-save-button"
                                  onClick={() => saveCategoryEdit(category.id)}
                                >
                                  Save
                                </button>

                                <button
                                  type="button"
                                  className="recurring-cancel-button"
                                  onClick={cancelEditingCategory}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="category-item-info">
                                <div
                                  className="category-icon"
                                  style={{
                                    color: category.color,
                                    backgroundColor: `${category.color}20`,
                                  }}
                                >
                                  <CategoryIcon name={category.icon} size={18} />
                                </div>

                                <span>{category.name}</span>
                              </div>

                              <div className="category-item-actions">
                                <button
                                  type="button"
                                  className="recurring-edit-button"
                                  onClick={() => startEditingCategory(category)}
                                  aria-label={`Edit ${category.name}`}
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  className="delete-button"
                                  onClick={() => deleteCategory(category.id)}
                                  aria-label={`Delete ${category.name}`}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Create category */}
                <div className="category-management-create">
                  <h3>New Category</h3>

                  <form className="category-create-form" onSubmit={addCategory}>
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(event) => setNewCategoryName(event.target.value)}
                      placeholder="New category name..."
                      maxLength={40}
                    />

                    <div className="category-form-options">
                      <CategoryIconPicker
                        value={newCategoryIcon}
                        onChange={setNewCategoryIcon}
                      />

                      <input
                        type="color"
                        value={newCategoryColor}
                        onChange={(event) => setNewCategoryColor(event.target.value)}
                        aria-label="Category color"
                      />
                    </div>

                    <button type="submit" disabled={!newCategoryName.trim()}>
                      <span>+</span> Create Category
                    </button>
                  </form>
                </div>
              </section>
            </div>
          </main>
              
          ) : activePage === 'reading' ? (
            <main
              className="reading-page"
              style={{
                '--page-accent': 'var(--accent)',
                '--page-completion': 'var(--success)',
              }}
            >
              {readingLoading ? (
                <p>Loading reading tracker...</p>
              ) : (
                <>
                  {/* Active and paused books */}
                  {readingData.books.filter(
                    (book) => book.status === 'reading' || book.status === 'paused'
                  ).length === 0 ? (
                    <section className="reading-current-card">
                      <div className="section-header">
                        <div>
                          <p className="section-label">YOUR LIBRARY</p>
                          <h2>No books being tracked</h2>
                        </div>
                      </div>
                      <p className="description">
                        Add a book below to start tracking your reading progress.
                      </p>
                    </section>
                  ) : (
                    readingData.books
                      .filter(
                        (book) => book.status === 'reading' || book.status === 'paused'
                      )
                      .map((book) => {
                        const progress = book.status === 'completed'
                          ? 100
                          : Math.round(
                              ((book.current_chapter - 1) / book.total_chapters) * 100
                            )

                        const remaining = Math.max(
                          0,
                          book.total_chapters - book.current_chapter + 1
                        )

                        return (
                          <section
                            className="reading-current-card"
                            key={book.id}
                            style={{ borderTop: '2px solid var(--accent)' }}
                          >
                            <div className="section-header">
                              <div>
                                <p className="section-label">
                                  {book.status === 'reading'
                                    ? 'CURRENTLY READING'
                                    : 'PAUSED BOOK'}
                                </p>
                                <h2>{book.book_title}</h2>
                              </div>

                              <span className="task-count">
                                {book.status === 'reading' ? 'Reading' : 'Paused'}
                              </span>
                            </div>

                            <div className="reading-progress-details">
                              <strong>
                                {book.status === 'reading'
                                  ? `Next chapter: ${book.current_chapter} of ${book.total_chapters}`
                                  : `Progress: ${book.current_chapter - 1} of ${book.total_chapters} chapters`}
                              </strong>
                              <span>{progress}% complete</span>
                            </div>

                            <div className="reading-progress-track">
                              <div
                                className="reading-progress-fill"
                                style={{
                                  width: `${progress}%`,
                                  background: 'linear-gradient(90deg, var(--accent), var(--success))',
                                }}
                              />
                            </div>

                            <p className="reading-remaining">
                              {book.status === 'reading'
                                ? `${remaining} ${remaining === 1 ? 'chapter' : 'chapters'} remaining.`
                                : `${remaining} ${remaining === 1 ? 'chapter' : 'chapters'} remaining.`}
                            </p>

                            {book.status === 'reading' && (
                              <p className="description">
                                Complete this book's scheduled chapter to advance its progress.
                              </p>
                            )}

                            <div className="reading-book-actions">
                              {book.status === 'reading' ? (
                                <button
                                  className="edit-button"
                                  onClick={() => updateBookStatus(book.id, 'paused')}
                                >
                                  Pause book
                                </button>
                              ) : (
                                <button
                                  className="dashboard-calendar-button"
                                  onClick={() => updateBookStatus(book.id, 'reading')}
                                >
                                  Resume reading
                                </button>
                              )}

                              <button
                                type="button"
                                className="icon-button delete-button"
                                onClick={() => deleteReadingBook(book.id)}
                                title="Remove book"
                                aria-label={`Remove ${book.book_title}`}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </section>
                        )
                      })
                  )}

                  {/* Add a new book */}
                  <section
                    className="reading-form-card"
                    style={{ borderTop: '2px solid var(--accent)' }}
                  >
                    <p className="section-label">NEW BOOK</p>
                    <h2>Start another book</h2>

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

                      <input
                        type="number"
                        min="1"
                        max={readingTotalChapters || undefined}
                        step="1"
                        value={readingCurrentChapter}
                        onChange={(event) => setReadingCurrentChapter(event.target.value)}
                        placeholder="Current chapter (optional)"
                      />

                      <button
                        type="submit"
                        disabled={readingSaving}
                        className={readingSaving ? 'saving' : ''}
                      >
                        {readingSaving ? 'Adding Book...' : 'Add Book'}
                      </button>
                    </form>

                    <p className="description">
                      Enter the next chapter you need to read. Leave this blank to start at
                      Chapter 1, or enter a chapter number if you're picking up where you left off.
                    </p>
                  </section>

                  {/* Finished books */}
                  <section
                    className="reading-history-card"
                    style={{ borderTop: '2px solid var(--success)' }}
                  >
                    <div className="section-header">
                      <div>
                        <p className="section-label">YOUR LIBRARY</p>
                        <h2>Finished Books</h2>
                      </div>

                      <span className="task-count">
                        {readingData.finished_books.length} books
                      </span>
                    </div>

                    {readingData.finished_books.length === 0 ? (
                      <p className="empty-message">
                        You haven't finished any books yet. Completed books will appear here.
                      </p>
                    ) : (
                      <div className="reading-history-list">
                        {readingData.finished_books.map((book) => (
                          <div className="reading-history-item" key={book.id}>
                            <div className="reading-history-info">
                              <strong>{book.book_title}</strong>
                              {book.total_chapters
                                ? <p>{book.total_chapters} chapters</p>
                                : <p>Chapter count not recorded</p>}
                            </div>

                            <div className="reading-history-actions">
                              <span>
                                {book.completed_at
                                  ? new Date(book.completed_at.replace(' ', 'T') + 'Z')
                                      .toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                      })
                                  : 'Date not recorded'}
                              </span>

                              <button
                                type="button"
                                className="icon-button delete-button"
                                onClick={() => deleteFinishedBook(book.id)}
                                title="Remove from completed history"
                                aria-label={`Remove ${book.book_title} from completed history`}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Manually add a previously read book */}
                  <section
                    className="reading-form-card"
                    style={{ borderTop: '2px solid var(--accent)' }}
                  >
                    <p className="section-label">READING HISTORY</p>
                    <h2>Add a previously read book</h2>

                    <form className="task-form" onSubmit={addPastBook}>
                      <input
                        type="text"
                        value={pastBookTitle}
                        onChange={(event) => setPastBookTitle(event.target.value)}
                        placeholder="Book title"
                        required
                      />

                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={pastBookChapters}
                        onChange={(event) => setPastBookChapters(event.target.value)}
                        placeholder="Total chapters"
                      />

                      <input
                        type="date"
                        value={pastBookDate}
                        onChange={(event) => setPastBookDate(event.target.value)}
                      />

                      <button type="submit" disabled={pastBookSaving}>
                        {pastBookSaving ? 'Saving...' : 'Add to History'}
                      </button>
                    </form>

                    <p className="description">
                      Add books you've read before without affecting your active reading progress.
                    </p>
                  </section>
                </>
              )}
            </main>


              ) : activePage === 'history' ? (
                <main
                  className="history-page"
                  style={{
                    '--page-accent': 'var(--accent)',
                    '--page-completion': 'var(--success)',
                  }}
                >
              
                {/* Weekly Review */}
                <section
                  className="weekly-review-card"
                  style={{ borderTop: '2px solid var(--accent)' }}
                >
                  <div className="section-header">
                    <div>
                      <p className="section-label">YOUR LAST 7 DAYS</p>
                      <h2>Weekly Review</h2>
                      <p className="weekly-review-subtitle">
                        {weeklyReviewData.weekDays[0]?.date &&
                          new Date(
                            `${weeklyReviewData.weekDays[0].date}T12:00:00`
                          ).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        {' — '}
                        {weeklyReviewData.weekDays[6]?.date &&
                          new Date(
                            `${weeklyReviewData.weekDays[6].date}T12:00:00`
                          ).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                      </p>
                    </div>

                    <span className="task-count">Last 7 days</span>
                  </div>

                  {historyLoading ? (
                    <p className="empty-message">Loading weekly review...</p>
                  ) : (
                    <>
                      <div className="weekly-review-stats">
                        <div className="weekly-review-stat">
                          <span>COMPLETED</span>
                          <strong>{weeklyReviewData.completedTasks}</strong>
                          <p>of {weeklyReviewData.totalTasks} tasks</p>
                        </div>

                        <div className="weekly-review-stat">
                          <span>COMPLETION RATE</span>
                          <strong>{weeklyReviewData.completionRate}%</strong>
                          <p>For the last 7 days</p>
                        </div>

                        <div className="weekly-review-stat">
                          <span>TOP DAY</span>
                          <strong>
                            {weeklyReviewData.mostProductiveDay?.dayName ?? '—'}
                          </strong>
                          <p>
                            {weeklyReviewData.mostProductiveDay
                              ? `${weeklyReviewData.mostProductiveDay.completedTasks} tasks completed`
                              : 'No completed tasks yet'}
                          </p>
                        </div>
                      </div>

                      <div className="weekly-review-breakdown">
                        <div className="weekly-review-breakdown-header">
                          <strong>Daily progress</strong>
                          <span>Previous 7 days</span>
                        </div>

                        <div className="weekly-review-days">
                          {weeklyReviewData.weekDays.map((day) => {
                            const percentage = day.totalTasks === 0
                              ? 0
                              : Math.round(
                                  (day.completedTasks / day.totalTasks) * 100
                                )

                            return (
                              <div className="weekly-review-day" key={day.date}>
                                <span>{day.dayName}</span>

                                <div className="weekly-review-day-track">
                                  <div
                                    style={{
                                      height: `${percentage}%`,
                                      background: 'linear-gradient(180deg, var(--accent), var(--success))',
                                    }}
                                  />
                                </div>

                                <strong>{day.completedTasks}</strong>
                              </div>
                            )
                          })}
                        </div>

                        <div className="weekly-review-insight">
                          <div className="weekly-review-insight-icon">
                            <Sparkles size={17} />
                          </div>

                          <div>
                            <strong>7-day insight</strong>
                            <p>
                              {weeklyReviewData.totalTasks === 0
                                ? "There are no tasks in the last 7 days yet. Add some tasks to begin tracking your progress."
                                : weeklyReviewData.completionRate >= 80
                                  ? "Excellent consistency over the last 7 days. Keep maintaining the habits that are working."
                                  : weeklyReviewData.completionRate >= 50
                                    ? "You're making progress. Focus on completing a few more of your outstanding tasks each day."
                                    : "Consider simplifying your daily task list and prioritizing the most important tasks first."}
                            </p>
                          </div>
                        </div>

                      </div>
                    </>
                  )}
                </section>


          {/* All-time productivity statistics */}
          <section className="history-stats">
            <div className="history-stat-card" style={{ borderTop: '2px solid var(--success)' }}>
              <p className="section-label">COMPLETION RATE</p>
              <h2 style={{ color: 'var(--success)' }}>{analyticsData?.summary?.completion_rate ?? 0}%</h2>
              <p>
                {analyticsData?.summary?.completed_tasks ?? 0} of{' '}
                {analyticsData?.summary?.total_tasks ?? 0} tasks completed
              </p>
            </div>

            <div className="history-stat-card" style={{ borderTop: '2px solid var(--accent)' }}>
              <p className="section-label">PRODUCTIVE DAYS</p>
              <h2>{analyticsData?.summary?.productive_days ?? 0}</h2>
              <p>Days with completed tasks</p>
            </div>

            <div className="history-stat-card" style={{ borderTop: '2px solid var(--success)' }}>
              <p className="section-label">PERFECT DAYS</p>
              <h2>{analyticsData?.summary?.perfect_days ?? 0}</h2>
              <p>All scheduled tasks completed</p>
            </div>

            <div className="history-stat-card" style={{ borderTop: '2px solid var(--accent)' }}>
              <p className="section-label">DAILY AVERAGE</p>
              <h2>{analyticsData?.summary?.average_completed_per_day ?? 0}</h2>
              <p>Completed tasks per productive day</p>
            </div>
          </section>

          {/* Productivity trends */}
          <section className="history-analytics-card" style={{ borderTop: '2px solid var(--accent)' }}>
            <div className="section-header history-analytics-header">
              <div>
                <p className="section-label">PRODUCTIVITY TRENDS</p>
                <h2>Completion Over Time</h2>
                <p className="history-card-description">
                  Completed tasks across months or years.
                </p>
              </div>

              <div
                className="history-trend-toggles"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div className="history-period-toggle" aria-label="Trend period">
                  <button
                    type="button"
                    className={analyticsPeriod === 'monthly' ? 'active' : ''}
                    onClick={() => setAnalyticsPeriod('monthly')}
                    aria-pressed={analyticsPeriod === 'monthly'}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    className={analyticsPeriod === 'yearly' ? 'active' : ''}
                    onClick={() => setAnalyticsPeriod('yearly')}
                    aria-pressed={analyticsPeriod === 'yearly'}
                  >
                    Yearly
                  </button>
                </div>

                <div className="history-period-toggle" aria-label="Trend metric">
                  <button
                    type="button"
                    className={analyticsMetric === 'tasks' ? 'active' : ''}
                    onClick={() => setAnalyticsMetric('tasks')}
                    aria-pressed={analyticsMetric === 'tasks'}
                  >
                    Tasks
                  </button>
                  <button
                    type="button"
                    className={analyticsMetric === 'percent' ? 'active' : ''}
                    onClick={() => setAnalyticsMetric('percent')}
                    aria-pressed={analyticsMetric === 'percent'}
                  >
                    Percent
                  </button>
                </div>
              </div>
            </div>

            {analyticsLoading ? (
              <p className="empty-message">Loading trends...</p>
            ) : selectedTrendData.length === 0 ? (
              <p className="empty-message">No trend data available yet.</p>
            ) : (
              <div className="history-trend-chart">
                {selectedTrendData.map((period) => {
                  const completionRate = period.total_tasks === 0
                    ? 0
                    : Math.round(
                        (period.completed_tasks / period.total_tasks) * 100
                      )

                  const chartValue = analyticsMetric === 'percent'
                    ? completionRate
                    : period.completed_tasks

                  const height = chartValue === 0
                    ? 0
                    : Math.max(
                        3,
                        Math.round(
                          (chartValue / (analyticsMetric === 'percent' ? 100 : maxTrendTasks)) * 100
                        )
                      )

                  const displayValue = analyticsMetric === 'percent'
                    ? `${completionRate}%`
                    : period.completed_tasks

                  const label = analyticsPeriod === 'yearly'
                    ? String(period.year)
                    : new Date(
                        `${period.month}-01T12:00:00`
                      ).toLocaleDateString('en-US', { month: 'short' })

                  const key = analyticsPeriod === 'yearly'
                    ? period.year
                    : period.month

                  return (
                    <div
                      className="history-trend-column"
                      key={key}
                      title={`${label}: ${completionRate}% (${period.completed_tasks} of ${period.total_tasks} tasks completed)`}
                    >
                      <strong>{displayValue}</strong>
                      <div className="history-trend-track">
                        <div
                          className="history-trend-fill"
                          style={{
                            height: `${height}%`,
                            background: 'linear-gradient(180deg, var(--accent), var(--success))',
                          }}
                        />
                      </div>
                      <span>{label}</span>
                    </div>
                  )
                })}
              </div>
            )}
            <p className="history-chart-caption">
              {analyticsMetric === 'percent'
                ? 'Percentage of tasks completed'
                : 'Number of completed tasks'}
            </p>
          </section>

          {/* Reading analytics */}
          <section className="history-analytics-card" style={{ borderTop: '2px solid var(--accent)' }}>
            <div className="section-header">
              <div>
                <p className="section-label">READING PROGRESS</p>
                <h2>Reading Analytics</h2>
                <p className="history-card-description">
                  Your reading consistency and progress.
                </p>
              </div>
              <BookOpen size={21} style={{ color: 'var(--accent)' }} />
            </div>

            {analyticsLoading ? (
              <p className="empty-message">Loading reading analytics...</p>
            ) : (
              <>
                <div className="reading-analytics-stats">
                  <div className="reading-analytics-stat">
                    <span>CURRENT STREAK</span>
                    <strong>{analyticsData?.reading?.streaks?.current ?? 0}</strong>
                    <p>Consecutive days</p>
                  </div>
                  <div className="reading-analytics-stat">
                    <span>LONGEST STREAK</span>
                    <strong>{analyticsData?.reading?.streaks?.longest ?? 0}</strong>
                    <p>Personal best</p>
                  </div>
                  <div className="reading-analytics-stat">
                    <span>CHAPTERS READ</span>
                    <strong>{analyticsData?.reading?.chapters?.all_time ?? 0}</strong>
                    <p>All time</p>
                  </div>
                  <div className="reading-analytics-stat">
                    <span>BOOKS FINISHED</span>
                    <strong>{analyticsData?.reading?.finished_books?.all_time ?? 0}</strong>
                    <p>
                      {analyticsData?.reading?.active_books ?? 0} active books
                    </p>
                  </div>
                </div>

                <div className="reading-goals-panel">
                  <div>
                    <strong>Reading goals</strong>
                    <p>Progress toward your daily and weekly targets.</p>
                  </div>

                  <div className="reading-goal-progress">
                    <div className="reading-goal-label">
                      <span>Today's chapters</span>
                      <strong>
                        {analyticsData?.reading?.daily_goal?.completed ?? 0}
                        {' / '}
                        {analyticsData?.reading?.daily_goal?.target ?? 1}
                      </strong>
                    </div>
                    <div className="reading-goal-track">
                      <div
                        style={{
                          width: `${Math.min(100, (
                            (analyticsData?.reading?.daily_goal?.completed ?? 0) /
                            Math.max(1, analyticsData?.reading?.daily_goal?.target ?? 1)
                          ) * 100)}%`,
                          background: 'linear-gradient(90deg, var(--accent), var(--success))',
                        }}
                      />
                    </div>
                  </div>

                  <div className="reading-goal-progress">
                    <div className="reading-goal-label">
                      <span>Reading days this week</span>
                      <strong>
                        {analyticsData?.reading?.weekly_goal?.completed ?? 0}
                        {' / '}
                        {analyticsData?.reading?.weekly_goal?.target ?? 5}
                      </strong>
                    </div>
                    <div className="reading-goal-track">
                      <div
                        style={{
                          width: `${Math.min(100, (
                            (analyticsData?.reading?.weekly_goal?.completed ?? 0) /
                            Math.max(1, analyticsData?.reading?.weekly_goal?.target ?? 5)
                          ) * 100)}%`,
                          background: 'linear-gradient(90deg, var(--accent), var(--success))',
                        }}
                      />
                    </div>
                  </div>

                  <form
                    className="reading-goal-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      saveReadingGoals()
                    }}
                  >
                    <label>
                      Daily chapter target
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={readingGoalDraft.daily_chapter_target}
                        onChange={(event) =>
                          setReadingGoalDraft((current) => ({
                            ...current,
                            daily_chapter_target: Number(event.target.value),
                          }))
                        }
                        required
                      />
                    </label>

                    <label>
                      Weekly reading-day target
                      <input
                        type="number"
                        min="1"
                        max="7"
                        value={readingGoalDraft.weekly_reading_days_target}
                        onChange={(event) =>
                          setReadingGoalDraft((current) => ({
                            ...current,
                            weekly_reading_days_target: Number(event.target.value),
                          }))
                        }
                        required
                      />
                    </label>

                    <button type="submit" disabled={savingReadingGoals}>
                      {savingReadingGoals ? 'Saving...' : 'Save goals'}
                    </button>
                  </form>
                </div>
              </>
            )}
          </section>

          {/* Category breakdown */}
          <section className="history-analytics-card" style={{ borderTop: '2px solid var(--accent)' }}>
            <div className="section-header">
              <div>
                <p className="section-label">TASK DISTRIBUTION</p>
                <h2>Category Breakdown</h2>
                <p className="history-card-description">
                  Completion across your task categories.
                </p>
              </div>
              <ChartNoAxesCombined size={21} style={{ color: 'var(--accent)' }} />
            </div>

            {analyticsLoading ? (
              <p className="empty-message">Loading categories...</p>
            ) : analyticsCategories.length === 0 ? (
              <p className="empty-message">No category data available yet.</p>
            ) : (
              <div className="history-category-list">
                {analyticsCategories.map((category) => {
                  const rate = category.total_tasks === 0
                    ? 0
                    : Math.round(
                        (category.completed_tasks / category.total_tasks) * 100
                      )

                  return (
                    <div className="history-category-row" key={category.category}>
                      <div className="history-category-heading">
                        <strong>{category.category}</strong>
                        <span>
                          {category.completed_tasks} / {category.total_tasks}
                          {' · '}{rate}%
                        </span>
                      </div>
                      <div className="history-category-track">
                        <div
                          style={{
                            width: `${rate}%`,
                            background: 'linear-gradient(90deg, var(--accent), var(--success))',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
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
                          style={{
                            width: `${percentage}%`,
                            background: 'linear-gradient(90deg, var(--accent), var(--success))',
                          }}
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

          <section className="settings-card">
            <div className="settings-section-heading">
              <h3>Theme & Appearance</h3>
              <p>Personalize the look and colors of your workspace.</p>
            </div>

            <div className="setting-item">
              <div>
                <strong>Color theme</strong>
                <p>Switch between dark and light appearance.</p>
              </div>

              <select
                value={theme}
                onChange={(event) => setTheme(event.target.value)}
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div className="setting-item">
              <div>
                <strong>Primary accent</strong>
                <p>Buttons, navigation, and progress indicators.</p>
              </div>

              <input
                className="accent-color-picker"
                type="color"
                value={accentColor}
                onChange={(event) => {
                  const nextColor = event.target.value
                  setAccentColor(nextColor)
                  setNewCategoryColor(nextColor)
                }}
                aria-label="Choose primary accent color"
              />
            </div>

            <div className="setting-item">
              <div>
                <strong>Secondary accent</strong>
                <p>Completion indicators and success states.</p>
              </div>

              <input
                className="accent-color-picker"
                type="color"
                value={secondaryAccentColor}
                onChange={(event) => setSecondaryAccentColor(event.target.value)}
                aria-label="Choose secondary accent color"
              />
            </div>

            <div className="appearance-preview">
              <span>Color preview</span>
              <div className="appearance-preview-colors">
                <span style={{ background: accentColor }} />
                <span style={{ background: secondaryAccentColor }} />
              </div>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-section-heading">
              <h3>Sidebar Pages</h3>
              <p>Choose which pages appear in your workspace navigation.</p>
            </div>

            {navigationItems
              .filter((item) => item.id !== 'settings')
              .map((item) => {
                const Icon = item.icon

                return (
                  <div className="setting-item" key={item.id}>
                    <div className="setting-page-label">
                      <Icon size={18} />
                      <div>
                        <strong>{item.label}</strong>
                        <p>
                          Show {item.label.toLowerCase()} in the sidebar.
                        </p>
                      </div>
                    </div>

                    <label className="setting-toggle">
                      <input
                        type="checkbox"
                        checked={visiblePages[item.id]}
                        onChange={(event) => {
                          setVisiblePages((current) => ({
                            ...current,
                            [item.id]: event.target.checked,
                          }))
                        }}
                      />
                      <span className="setting-toggle-slider" />
                    </label>
                  </div>
                )
              })}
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
              <h3>Apple Calendars</h3>
              <p>Choose which Apple Calendars are imported and displayed in Kaizen.</p>
            </div>

            <div className="apple-calendar-settings">
              {appleCalendarSyncError && (
                <div className="integration-warning" role="status">
                  <span>{appleCalendarSyncError}</span>
                  <button type="button" onClick={() => void syncAppleCalendar()}>
                    Try again
                  </button>
                </div>
              )}
              <div className="apple-calendar-settings-header">
                <div>
                  <h4>Calendars to display</h4>
                  <p>
                    {appleCalendars.filter((calendar) => calendar.is_selected).length}
                    {' of '}
                    {appleCalendars.length} selected
                  </p>
                </div>

                <div className="apple-calendar-actions">
                  <button
                    type="button"
                    onClick={() =>
                      saveAppleCalendarSelection(
                        appleCalendars.map((calendar) => calendar.calendar_identifier)
                      )
                    }
                  >
                    Select all
                  </button>

                  <button
                    type="button"
                    onClick={() => saveAppleCalendarSelection([])}
                  >
                    Deselect all
                  </button>
                </div>
              </div>

              {appleCalendarsLoading ? (
                <p className="apple-calendar-loading">Loading calendars...</p>
              ) : appleCalendars.length === 0 ? (
                <p className="apple-calendar-empty">
                  No Apple Calendars found. Try syncing your calendar first.
                </p>
              ) : (
                <div className="apple-calendar-list">
                  {appleCalendars.map((calendar) => (
                    <label
                      className="apple-calendar-option"
                      key={calendar.calendar_identifier}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(calendar.is_selected)}
                        onChange={(event) => {
                          const selectedIdentifiers = appleCalendars
                            .filter((item) => item.is_selected)
                            .map((item) => item.calendar_identifier)

                          const updatedIdentifiers = event.target.checked
                            ? [...selectedIdentifiers, calendar.calendar_identifier]
                            : selectedIdentifiers.filter(
                                (id) => id !== calendar.calendar_identifier
                              )

                          saveAppleCalendarSelection(updatedIdentifiers)
                        }}
                      />

                      <span>
                        {calendar.calendar_source
                          ? `${calendar.calendar_title} · ${calendar.calendar_source}`
                          : calendar.calendar_title}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-section-heading">
              <h3>About Kaizen</h3>
              <p>Application information and release details.</p>
            </div>

            <div className="setting-item">
              <div>
                <strong>Kaizen</strong>
                <p>Personal productivity, task management, and daily planning.</p>
              </div>
              <span className="settings-status">Version {appVersion}</span>
            </div>
            <div className="setting-item">
              <div>
                <strong>Updates</strong>
                <p>Kaizen currently uses manual updates. Install a newer release DMG to update the application. Your locally stored tasks and reading progress are preserved.</p>
              </div>
              <span className="settings-status">Manual updates</span>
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
