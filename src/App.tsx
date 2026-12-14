import { useEffect, useState } from 'react'
import { onAuthStateChanged, signOut, sendPasswordResetEmail, type User } from 'firebase/auth'
import { auth, db } from './firebase'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import Auth from './Auth'

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import './App.css'
import './Settings.css'

type Expense = {
  id: number
  title: string
  amount: number
  category: string
  date: string
  notes: string
}

type Page = 'Dashboard' | 'Transactions' | 'Monthly Reports' | 'My Savings' | 'Settings'

const COLORS = ['#123C32', '#236B55', '#48A982', '#85C9A8', '#C7E8D8', '#D5A85B', '#8A9B91']

function getDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function App() {
  const today = getDateKey(new Date())
    const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(true)
  const [loadedUid, setLoadedUid] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setDataLoading(!!currentUser)
      setLoadedUid(null)
      setUser(currentUser)
      setAuthLoading(false)
      if (!currentUser) setDataLoading(false)
    })

    return unsubscribe
  }, [])

  const [page, setPage] = useState<Page>('Dashboard')
  const [budget, setBudget] = useState(() =>
    Number(localStorage.getItem('pockexa-budget')) || 60
  )
  const [specialBudgets, setSpecialBudgets] = useState<Record<string, number>>(() => {
  try {
    return JSON.parse(localStorage.getItem('pockexa-special-budgets') || '{}')
  } catch {
    return {}
  }
})

const [budgetDate, setBudgetDate] = useState(today)
  const [newSpecialBudget, setNewSpecialBudget] = useState('')
 const [startDate, setStartDate] = useState(() =>
  localStorage.getItem('pockexa-start-date') || today
)

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('pockexa-expenses') || '[]')
    } catch {
      return []
    }
  })

  const [holidays, setHolidays] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('pockexa-holidays') || '[]')
    } catch {
      return []
    }
  })

  const defaultCategories: string[] = ['Travel', 'Food', 'Snacks', 'Stationery', 'Shopping', 'College Expenses', 'Other']
  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('pockexa-categories') || 'null')
      return Array.isArray(saved) && saved.length ? saved : defaultCategories
    } catch { return defaultCategories }
  })
  const [newCategory, setNewCategory] = useState('')
  const [collegeDays, setCollegeDays] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem('pockexa-college-days') || '[1,2,3,4,5]') }
    catch { return [1, 2, 3, 4, 5] }
  })
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('pockexa-dark-mode') === 'true')
  const [dailyReminder, setDailyReminder] = useState(() => localStorage.getItem('pockexa-daily-reminder') === 'true')
  const [budgetReminder, setBudgetReminder] = useState(() => localStorage.getItem('pockexa-budget-reminder') !== 'false')
  const [notificationStatus, setNotificationStatus] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showBudgetForm, setShowBudgetForm] = useState(false)
  const [newBudget, setNewBudget] = useState(String(budget))
  const [holidayDate, setHolidayDate] = useState(today)

  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(categories[0] || 'Food')
  const [date, setDate] = useState(today)
  const [notes, setNotes] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [dateFilter, setDateFilter] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7))

  // Load and save each account's data using its Firebase UID.
  useEffect(() => {
    if (!user) return

    let cancelled = false
    const currentUser = user

    async function loadUserData() {
      try {
        const userRef = doc(db, 'users', currentUser.uid)
        const snapshot = await getDoc(userRef)
        if (cancelled) return

        if (snapshot.exists()) {
          const data = snapshot.data()
          setBudget(data.budget ?? 60)
          setSpecialBudgets(data.specialBudgets ?? {})
          setStartDate(data.startDate ?? today)
          setExpenses(data.expenses ?? [])
          setHolidays(data.holidays ?? [])
          setCategories(data.categories ?? defaultCategories)
          setCollegeDays(data.collegeDays ?? [1, 2, 3, 4, 5])
          setDarkMode(data.darkMode ?? false)
          setDailyReminder(data.dailyReminder ?? false)
          setBudgetReminder(data.budgetReminder ?? true)
        } else {
          const isOriginalAccount = currentUser.email?.toLowerCase() === 'snehashinde.career@gmail.com'
          const initialData = isOriginalAccount ? {
            budget, specialBudgets, startDate, expenses, holidays,
            categories, collegeDays, darkMode, dailyReminder, budgetReminder,
          } : {
            budget: 60, specialBudgets: {}, startDate: today, expenses: [],
            holidays: [], categories: defaultCategories, collegeDays: [1, 2, 3, 4, 5],
            darkMode: false, dailyReminder: false, budgetReminder: true,
          }

          if (!isOriginalAccount) {
            setBudget(60)
            setSpecialBudgets({})
            setStartDate(today)
            setExpenses([])
            setHolidays([])
            setCategories(defaultCategories)
            setCollegeDays([1, 2, 3, 4, 5])
            setDarkMode(false)
            setDailyReminder(false)
            setBudgetReminder(true)
          }
          await setDoc(userRef, initialData)
        }

        if (!cancelled) setLoadedUid(currentUser.uid)
      } catch (error) {
        console.error('Error loading account data:', error)
        alert('Could not load your cloud data. Please check your internet and try again.')
      } finally {
        if (!cancelled) setDataLoading(false)
      }
    }

    loadUserData()
    return () => { cancelled = true }
  }, [user])

  useEffect(() => {
    if (!user || dataLoading || loadedUid !== user.uid) return

    setDoc(doc(db, 'users', user.uid), {
      budget, specialBudgets, startDate, expenses, holidays, categories,
      collegeDays, darkMode, dailyReminder, budgetReminder,
    }).catch((error) => {
      console.error('Error saving account data:', error)
    })
  }, [user, dataLoading, loadedUid, budget, specialBudgets, startDate, expenses, holidays, categories, collegeDays, darkMode, dailyReminder, budgetReminder])

  function isCollegeDay(dateKey: string) {
    const day = new Date(`${dateKey}T12:00:00`).getDay()
    return collegeDays.includes(day) && !holidays.includes(dateKey)
  }

function getAllowance(dateKey: string) {
  const specialBudget = specialBudgets[dateKey]

  if (specialBudget !== undefined) {
    return specialBudget
  }

  return isCollegeDay(dateKey) ? budget : 0
}


const todayAllowance = getAllowance(today)
  useEffect(() => {
    if (!user || typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const todayTotal = expenses.filter((item) => item.date === today).reduce((sum, item) => sum + item.amount, 0)
    if (dailyReminder && todayTotal === 0 && localStorage.getItem('pockexa-last-daily-notice') !== today) {
      new Notification('POCKEXA reminder', { body: 'Aaj ke college expenses add karna mat bhoolna!' })
      localStorage.setItem('pockexa-last-daily-notice', today)
    }
    if (budgetReminder && todayAllowance > 0 && todayTotal > todayAllowance && localStorage.getItem('pockexa-last-budget-notice') !== today) {
      new Notification('POCKEXA budget alert', { body: `You have crossed today's budget of ₹${todayAllowance}.` })
      localStorage.setItem('pockexa-last-budget-notice', today)
    }
  }, [user, expenses, today, todayAllowance, dailyReminder, budgetReminder])

  const todayExpenses = expenses
    .filter((expense) => expense.date === today)
    .reduce((total, expense) => total + expense.amount, 0)

  const remaining = todayAllowance - todayExpenses

  const spentPercentage = todayAllowance > 0
    ? Math.min((todayExpenses / todayAllowance) * 100, 100)
    : 0

  let totalSavings = 0
  const currentDate = new Date(`${startDate}T12:00:00`)
  const lastDate = new Date(`${today}T12:00:00`)

  while (currentDate <= lastDate) {
    const dateKey = getDateKey(currentDate)
const dailyAllowance = getAllowance(dateKey)

if (dailyAllowance > 0) {
  const dailyExpenses = expenses
    .filter((expense) => expense.date === dateKey)
    .reduce((total, expense) => total + expense.amount, 0)

  totalSavings += Math.max(0, dailyAllowance - dailyExpenses)
}
    currentDate.setDate(currentDate.getDate() + 1)
  }

  const savingsHistory: { date: string; amount: number }[] = []
  const historyDate = new Date(`${startDate}T12:00:00`)

  while (historyDate <= lastDate) {
    const dateKey = getDateKey(historyDate)

    const dailyAllowance = getAllowance(dateKey)
    if (dailyAllowance > 0) {
      const dailyExpenses = expenses
        .filter((expense) => expense.date === dateKey)
        .reduce((total, expense) => total + expense.amount, 0)

      savingsHistory.push({
        date: dateKey,
        amount: Math.max(0, dailyAllowance - dailyExpenses),
      })
    }

    historyDate.setDate(historyDate.getDate() + 1)
  }

  const thisMonthSavings = savingsHistory
    .filter((item) => item.date.startsWith(today.slice(0, 7)))
    .reduce((total, item) => total + item.amount, 0)

  const visibleSavingsHistory = savingsHistory
    .filter((item) => item.amount > 0)
    .reverse()

  const totalOverspending = expenses.reduce((total, expense) => {
    const dailyTotal = expenses
      .filter((item) => item.date === expense.date)
      .reduce((sum, item) => sum + item.amount, 0)

    const dailyAllowance = getAllowance(expense.date)

    return dailyTotal > dailyAllowance ? total + expense.amount : total
  }, 0)

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      expense.title.toLowerCase().includes(search.toLowerCase()) ||
      expense.notes.toLowerCase().includes(search.toLowerCase())

    const matchesCategory =
      categoryFilter === 'All' || expense.category === categoryFilter

    const matchesDate = !dateFilter || expense.date === dateFilter

    return matchesSearch && matchesCategory && matchesDate
  })

  const filteredTotal = filteredExpenses.reduce(
    (total, expense) => total + expense.amount,
    0
  )

  const monthlyExpenses = expenses.filter(
    (expense) => expense.date.startsWith(selectedMonth)
  )

  const monthlyTotal = monthlyExpenses.reduce(
    (total, expense) => total + expense.amount,
    0
  )

  const monthStart = new Date(`${selectedMonth}-01T12:00:00`)
  const monthEnd = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth() + 1,
    0
  )

  let monthlyBudget = 0
  const reportDate = new Date(monthStart)

  while (reportDate <= monthEnd && reportDate <= lastDate) {
    const dateKey = getDateKey(reportDate)

    if (dateKey >= startDate) {
      monthlyBudget += getAllowance(dateKey)
    }

    reportDate.setDate(reportDate.getDate() + 1)
  }

  const monthlySavings = Math.max(0, monthlyBudget - monthlyTotal)

  const averageDailySpending = monthlyExpenses.length > 0
    ? monthlyTotal / new Set(monthlyExpenses.map((item) => item.date)).size
    : 0

  const dailyTotals = Object.values(
    monthlyExpenses.reduce((groups, expense) => {
      groups[expense.date] ??= {
        date: expense.date,
        amount: 0,
      }
      groups[expense.date].amount += expense.amount
      return groups
    }, {} as Record<string, { date: string; amount: number }>)
  ).sort((a, b) => a.date.localeCompare(b.date))

  const highestSpendingDay = dailyTotals.reduce(
    (highest, current) => current.amount > highest.amount ? current : highest,
    { date: '—', amount: 0 }
  )

  const categoryTotals = Object.values(
    monthlyExpenses.reduce((groups, expense) => {
      groups[expense.category] ??= {
        name: expense.category,
        value: 0,
      }
      groups[expense.category].value += expense.amount
      return groups
    }, {} as Record<string, { name: string; value: number }>)
  )
  const highestCategory = categoryTotals.reduce(
  (highest, current) =>
    current.value > highest.value ? current : highest,
  { name: 'None', value: 0 }
)

const smartTips: string[] = []

if (monthlyTotal === 0) {
  smartTips.push('Start recording your expenses to receive personalised saving tips.')
} else {
  const highestCategoryPercentage =
    (highestCategory.value / monthlyTotal) * 100

  if (highestCategoryPercentage >= 40) {
    smartTips.push(
      `${highestCategory.name} accounts for ${Math.round(highestCategoryPercentage)}% of your spending. Try setting a limit for this category.`
    )
  }

  if (averageDailySpending > (monthlyBudget / Math.max(1, new Set(monthlyExpenses.map((item) => item.date)).size))) {
    smartTips.push(
      'Your average daily spending is higher than your daily budget. Try reducing unnecessary expenses.'
    )
  } else {
    smartTips.push(
      'Your average daily spending is within your daily budget. Keep maintaining this habit!'
    )
  }

  if (monthlySavings > 0) {
    smartTips.push(
      `You have ₹${monthlySavings.toLocaleString('en-IN')} remaining in your monthly budget. Keep saving!`
    )
  }

  if (smartTips.length === 0) {
    smartTips.push('Keep tracking your expenses regularly to understand your spending habits.')
  }
}

  const budgetChartData = [
    { name: 'Budget', amount: monthlyBudget },
    { name: 'Expenses', amount: monthlyTotal },
    { name: 'Savings', amount: monthlySavings },
  ]

  const monthlyOverspendingDays = dailyTotals.filter((day) => {
  const allowance = getAllowance(day.date)
    return day.amount > allowance
  }).length

  const monthlyWithinBudgetDays = dailyTotals.filter((day) => {
   const allowance = getAllowance(day.date)
    return day.amount <= allowance
  }).length

  function resetForm() {
    setTitle('')
    setAmount('')
    setCategory(categories[0] || 'Other')
    setDate(today)
    setNotes('')
    setEditingId(null)
    setShowForm(false)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const expenseData: Expense = {
      id: editingId ?? Date.now(),
      title,
      amount: Number(amount),
      category,
      date,
      notes,
    }

    if (editingId !== null) {
      setExpenses((previous) =>
        previous.map((expense) =>
          expense.id === editingId ? expenseData : expense
        )
      )
    } else {
      setExpenses((previous) => [expenseData, ...previous])
    }

    resetForm()
  }

  function handleEdit(expense: Expense) {
    setTitle(expense.title)
    setAmount(String(expense.amount))
    setCategory(expense.category)
    setDate(expense.date)
    setNotes(expense.notes)
    setEditingId(expense.id)
    setShowForm(true)
    setPage('Dashboard')
  }

  function handleDelete(id: number) {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      setExpenses((previous) =>
        previous.filter((expense) => expense.id !== id)
      )
    }
  }

  function handleBudgetSave(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
    const value = Number(newBudget)

    if (value > 0) {
      setBudget(value)
      setShowBudgetForm(false)
    }
  }

  function handleSpecialBudgetSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const value = Number(newSpecialBudget)

    if (!budgetDate || !Number.isFinite(value) || value <= 0) {
      alert('Please choose a date and enter an allowance greater than zero.')
      return
    }

    setSpecialBudgets((previous) => ({ ...previous, [budgetDate]: value }))
    setNewSpecialBudget('')
  }

  function removeSpecialBudget(dateToRemove: string) {
    setSpecialBudgets((previous) => {
      const updated = { ...previous }
      delete updated[dateToRemove]
      return updated
    })
  }

  function addHoliday(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!holidays.includes(holidayDate)) {
      setHolidays((previous) => [...previous, holidayDate].sort())
    }
  }

  function removeHoliday(dateToRemove: string) {
    setHolidays((previous) =>
      previous.filter((holiday) => holiday !== dateToRemove)
    )
  }

  function downloadBackup() {
    const backupData = {
      app: 'POCKEXA',
      version: 1,
      exportedAt: new Date().toISOString(),
      budget,
      startDate,
      expenses,
      holidays,
      specialBudgets,
      categories,
      collegeDays,
    }

    const blob = new Blob(
      [JSON.stringify(backupData, null, 2)],
      { type: 'application/json' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `pockexa-backup-${today}.json`
    link.click()

    URL.revokeObjectURL(url)
  }

  function restoreBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()

    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result))

        const valid =
          data.app === 'POCKEXA' &&
          typeof data.budget === 'number' &&
          data.budget > 0 &&
          typeof data.startDate === 'string' &&
          Array.isArray(data.expenses) &&
          Array.isArray(data.holidays) &&
          data.expenses.every((item: any) =>
            typeof item.id === 'number' &&
            typeof item.title === 'string' &&
            typeof item.amount === 'number' &&
            typeof item.category === 'string' &&
            typeof item.date === 'string' &&
            typeof item.notes === 'string'
          ) &&
          data.holidays.every((item: unknown) =>
            typeof item === 'string'
          ) &&
          (data.specialBudgets === undefined ||
            (typeof data.specialBudgets === 'object' &&
              data.specialBudgets !== null &&
              !Array.isArray(data.specialBudgets) &&
              Object.values(data.specialBudgets).every((value) =>
                typeof value === 'number' && Number.isFinite(value) && value > 0
              )))

        if (!valid) {
          alert('Invalid POCKEXA backup file.')
          return
        }

        if (!window.confirm(
          'Restore this backup? Your current expenses, budget and holidays will be replaced.'
        )) return

        setBudget(data.budget)
        setStartDate(data.startDate)
        setExpenses(data.expenses)
        setHolidays(data.holidays)
        setSpecialBudgets(data.specialBudgets ?? {})
        if (Array.isArray(data.categories) && data.categories.every((item: unknown) => typeof item === 'string')) setCategories(data.categories)
        if (Array.isArray(data.collegeDays) && data.collegeDays.every((item: unknown) => typeof item === 'number' && Number.isInteger(item) && item >= 0 && item <= 6)) setCollegeDays(data.collegeDays)

        alert('Backup restored successfully!')
      } catch {
        alert('Could not read this backup file.')
      }

      e.target.value = ''
    }

    reader.readAsText(file)
  }

  function ExpenseForm() {
    return (
      <form className="expense-form" onSubmit={handleSubmit}>
        <h3>{editingId !== null ? 'Edit Expense' : 'Add New Expense'}</h3>

        <label>Expense Title</label>
        <input
          type="text"
          placeholder="e.g. College lunch"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <label>Amount (₹)</label>
        <input
          type="number"
          placeholder="Enter amount"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <label>Category</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>

        <label>Date</label>
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        <label>Notes (Optional)</label>
        <textarea
          placeholder="Add a note..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <button type="submit" className="save-expense-btn">
          {editingId !== null ? 'Update Expense' : 'Save Expense'}
        </button>
      </form>
    )
  }

  function ExpenseList({ items }: { items: Expense[] }) {
    if (items.length === 0) {
      return <p className="empty-message">No transactions found.</p>
    }

    return (
      <div className="expense-list">
        {items.map((expense) => (
          <div className="expense-item" key={expense.id}>
            <div>
              <strong>{expense.title}</strong>
              <p>{expense.category} · {expense.date}</p>
              {expense.notes && <small>{expense.notes}</small>}
            </div>

            <strong>₹{expense.amount.toLocaleString('en-IN')}</strong>

            <div className="expense-actions">
              <button className="edit-btn" onClick={() => handleEdit(expense)}>
                Edit
              </button>
              <button
                className="delete-btn"
                onClick={() => handleDelete(expense.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  function MonthlyReports() {
    return (
      <>
        <section className="welcome">
          <div>
            <h1>Your Money, Your Insights.</h1>
            <p>Understand your spending habits month by month.</p>
          </div>
          <span>📊</span>
        </section>

        <section className="transactions">
          <div className="section-heading">
            <div>
              <h2>Monthly Overview</h2>
              <p className="section-subtitle">Select a month to view your report.</p>
            </div>

            <input
              className="month-picker"
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              max={today.slice(0, 7)}
            />
          </div>
        </section>

        <section className="stats">
          <div className="stat-card">
            <p>Total Expenses</p>
            <h2>₹{monthlyTotal.toLocaleString('en-IN')}</h2>
            <small>Money spent this month</small>
          </div>

          <div className="stat-card">
            <p>Monthly Savings</p>
            <h2>₹{monthlySavings.toLocaleString('en-IN')}</h2>
            <small>Budget remaining after expenses</small>
          </div>

          <div className="stat-card">
            <p>Average Daily Spending</p>
            <h2>₹{Math.round(averageDailySpending).toLocaleString('en-IN')}</h2>
            <small>Average on days with expenses</small>
          </div>

          <div className="stat-card">
            <p>Highest Spending Day</p>
            <h2>
              {highestSpendingDay.amount > 0
                ? `₹${highestSpendingDay.amount}`
                : '₹0'}
            </h2>
            <small>{highestSpendingDay.date}</small>
          </div>
        </section>

        <section className="stats">
          <div className="stat-card">
            <p>Within Budget Days</p>
            <h2>{monthlyWithinBudgetDays}</h2>
            <small>Days with recorded expenses</small>
          </div>

          <div className="stat-card">
            <p>Overspending Days</p>
            <h2>{monthlyOverspendingDays}</h2>
            <small>Days exceeding allowance</small>
          </div>
        </section>

        <section className="report-grid">
          <div className="transactions report-chart">
            <h2>Budget vs Expenses</h2>
            <p className="section-subtitle">Monthly financial comparison</p>

            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={budgetChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value}`} />
                <Bar dataKey="amount" fill="#236B55" radius={[7, 7, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="transactions report-chart">
            <h2>Category-wise Spending</h2>
            <p className="section-subtitle">Where your money goes</p>

            {categoryTotals.length === 0 ? (
              <p className="empty-message">No expense data for this month.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={categoryTotals}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {categoryTotals.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `₹${value}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="transactions report-chart">

<section className="insights-grid">
  <div className="transactions insight-card">
    <span className="insight-icon">🏆</span>
    <h2>Highest Spending Category</h2>

    {highestCategory.value > 0 ? (
      <>
        <h3>{highestCategory.name}</h3>
        <p>
          ₹{highestCategory.value.toLocaleString('en-IN')}
        </p>
        <small>Your biggest spending category this month.</small>
      </>
    ) : (
      <p className="section-subtitle">No spending data available.</p>
    )}
  </div>

  <div className="transactions insight-card">
    <span className="insight-icon">💡</span>
    <h2>Smart Saving Tips</h2>

    <div className="tips-list">
      {smartTips.map((tip, index) => (
        <div className="tip-item" key={index}>
          <span>✓</span>
          <p>{tip}</p>
        </div>
      ))}
    </div>
  </div>
</section>

          <h2>Daily Spending Trend</h2>
          <p className="section-subtitle">Your spending on each recorded day</p>

          {dailyTotals.length === 0 ? (
            <p className="empty-message">No expense data for this month.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyTotals}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value}`} />
                <Bar dataKey="amount" fill="#48A982" radius={[7, 7, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>
      </>
    )
  }
    function SavingsPage() {
    return (
      <>
        <section className="welcome">
          <div>
            <h1>Your savings, simply tracked.</h1>
            <p>Every little amount you save adds up.</p>
          </div>
          <span>💚</span>
        </section>

        <section className="stats">
          <div className="stat-card">
            <p>Total Savings</p>
            <h2>₹{totalSavings.toLocaleString('en-IN')}</h2>
            <small>Saved across college days</small>
          </div>

          <div className="stat-card">
            <p>This Month's Savings</p>
            <h2>₹{thisMonthSavings.toLocaleString('en-IN')}</h2>
            <small>Saved during {new Date(`${today.slice(0, 7)}-01T12:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</small>
          </div>
        </section>

        <section className="transactions">
          <h2>Savings History</h2>
          <p className="section-subtitle">Your unspent allowance by college day.</p>

          {visibleSavingsHistory.length === 0 ? (
            <p className="empty-message">No savings recorded yet. Your saved amounts will appear here.</p>
          ) : (
            <div className="expense-list">
              {visibleSavingsHistory.map((item) => (
                <div className="expense-item" key={item.date}>
                  <div>
                    <strong>{new Date(`${item.date}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                    <p>Unspent daily allowance</p>
                  </div>
                  <strong className="savings-history-amount">+₹{item.amount.toLocaleString('en-IN')}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </>
    )
  }
    if (authLoading) {
    return <p>Loading POCKEXA...</p>
  }

  if (!user) {
    return <Auth />
  }

  if (dataLoading || loadedUid !== user.uid) {
    return <p>Loading your POCKEXA data...</p>
  }

  return (
    <div className={`app${darkMode ? ' dark-theme' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">₹</div>
          <h2>POCKEXA</h2>
        </div>

        <nav>
          <p
            className={page === 'Dashboard' ? 'active' : ''}
            onClick={() => setPage('Dashboard')}
          >
            ▦ Dashboard
          </p>

          <p
            className={page === 'Transactions' ? 'active' : ''}
            onClick={() => setPage('Transactions')}
          >
            ↗ Transactions
          </p>

          <p
            className={page === 'Monthly Reports' ? 'active' : ''}
            onClick={() => setPage('Monthly Reports')}
          >
            ◷ Monthly Reports
          </p>

          <p
            className={page === 'My Savings' ? 'active' : ''}
            onClick={() => setPage('My Savings')}
          >
            ◎ My Savings
          </p>
        </nav>

        <div className="sidebar-bottom">
          <p
            className={page === 'Settings' ? 'active' : ''}
            onClick={() => setPage('Settings')}
          >
            ⚙ Settings
          </p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>{page}</h2>
            <p>
              {page === 'Dashboard'
                ? "Welcome back! Here's your financial overview."
                : page === 'Transactions'
                  ? 'View and manage all your expenses.'
                  : page === 'Monthly Reports'
                  ? 'Your monthly financial insights.'
                  : page === 'My Savings'
                    ? 'A simple view of the money you have saved.'
                    : 'Manage your POCKEXA preferences and data.'}
            </p>
          </div>
         <button
  className="profile"
  onClick={() => signOut(auth)}
>
  Logout
</button>
        </header>

        {page === 'Dashboard' ? (
          <>

            <section className="welcome">
              <div>
                <h1>Manage your money smarter.</h1>
                <p>Track your expenses. Build your savings.</p>
              </div>
              <span>💰</span>
            </section>

            <section className="stats">
              <div className="stat-card">
                <p>Today's Budget</p>
                <h2>₹{todayAllowance}</h2>
                <small>
                  {todayAllowance === 0
                    ? 'Weekend or college holiday'
                    : 'Daily allowance'}
                </small>
                <button
                  className="small-action"
                  onClick={() => {
                    setNewBudget(String(budget))
                    setShowBudgetForm(!showBudgetForm)
                  }}
                >
                  Edit Budget
                </button>
              </div>

              <div className="stat-card">
                <p>Today's Expenses</p>
                <h2>₹{todayExpenses}</h2>
                <small>Money spent today</small>
              </div>

              <div className="stat-card">
                <p>Remaining Balance</p>
                <h2 style={{ color: remaining < 0 ? '#d9534f' : undefined }}>
                  ₹{remaining}
                </h2>
                <small>{remaining < 0 ? 'Over budget' : 'Available today'}</small>
              </div>

              <div className="stat-card">
                <p>Total Savings</p>
                <h2>₹{totalSavings}</h2>
                <small>Unspent college-day allowance</small>
              </div>
            </section>

            {showBudgetForm && (
              <form className="settings-panel" onSubmit={handleBudgetSave}>
                <h3>Change Daily Budget</h3>
                <label>Daily allowance (₹)</label>
                <input
                  type="number"
                  min="1"
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  required
                />
                <button type="submit" className="save-expense-btn">
                  Save Budget
                </button>
              </form>
            )}
          

            <section className="budget-section">
              <h2>Daily Budget Overview</h2>
              {todayAllowance === 0 ? (
                <p>No college allowance today. Enjoy your day!</p>
              ) : (
                <p>
                  You've spent ₹{todayExpenses} out of ₹{todayAllowance} today.
                </p>
              )}

              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${spentPercentage}%` }}
                />
              </div>

              <div className="budget-details">
                <span>{Math.round(spentPercentage)}% spent</span>
                <span>
                  {remaining < 0
                    ? `₹${Math.abs(remaining)} overspent`
                    : `₹${remaining} remaining`}
                </span>
              </div>
            </section>

            <section className="transactions">
              <div className="section-heading">
                <div>
                  <h2>Recent Transactions</h2>
                  <p className="section-subtitle">Your latest expenses</p>
                </div>

                <button
                  className="add-expense-btn"
                  onClick={() => showForm ? resetForm() : setShowForm(true)}
                >
                  {showForm ? 'Close' : '+ Add Expense'}
                </button>
              </div>

              {showForm && ExpenseForm()}
              {ExpenseList({ items: expenses.slice(0, 5) })}

              {expenses.length > 5 && (
                <button
                  className="small-action"
                  onClick={() => setPage('Transactions')}
                >
                  View All Transactions
                </button>
              )}
            </section>

            <section className="transactions">
              <h2>Overspending Summary</h2>
              <h2 className="overspending-amount">₹{totalOverspending}</h2>
              <p className="section-subtitle">
                Expenses recorded on dates where spending exceeded that date's allowance.
              </p>
            </section>
          </>
        ) : page === 'Transactions' ? (
          <>
            <section className="welcome">
              <div>
                <h1>All your transactions.</h1>
                <p>Search, filter and manage your expenses.</p>
              </div>
              <span>📊</span>
            </section>

            <section className="stats">
              <div className="stat-card">
                <p>Total Transactions</p>
                <h2>{expenses.length}</h2>
                <small>All recorded expenses</small>
              </div>

              <div className="stat-card">
                <p>Total Amount</p>
                <h2>₹{expenses.reduce((sum, item) => sum + item.amount, 0)}</h2>
                <small>Across all transactions</small>
              </div>

              <div className="stat-card">
                <p>Filtered Transactions</p>
                <h2>{filteredExpenses.length}</h2>
                <small>Matching your filters</small>
              </div>

              <div className="stat-card">
                <p>Filtered Amount</p>
                <h2>₹{filteredTotal}</h2>
                <small>Based on current filters</small>
              </div>
            </section>

            <section className="transactions">
              <div className="section-heading">
                <div>
                  <h2>Transaction History</h2>
                  <p className="section-subtitle">
                    Find any expense from your records.
                  </p>
                </div>

                <button
                  className="add-expense-btn"
                  onClick={() => {
                    resetForm()
                    setPage('Dashboard')
                    setShowForm(true)
                  }}
                >
                  + Add Expense
                </button>
              </div>

              <div className="transaction-filters">
                <input
                  type="search"
                  placeholder="Search by title or notes..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {categories.map((item) => <option key={item}>{item}</option>)}
                </select>

                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />

                <button
                  className="clear-filter-btn"
                  onClick={() => {
                    setSearch('')
                    setCategoryFilter('All')
                    setDateFilter('')
                  }}
                >
                  Clear Filters
                </button>
              </div>

              <div className="filtered-total">
                Showing {filteredExpenses.length} transactions · Total: ₹
                {filteredTotal.toLocaleString('en-IN')}
              </div>

              {ExpenseList({ items: filteredExpenses })}
            </section>
          </>
        ) : page === 'Monthly Reports' ? (
          MonthlyReports()
        ) : page === 'My Savings' ? (
          SavingsPage()
        ) : (
          <>
            <section className="welcome">
              <div>
                <h1>Your POCKEXA Settings</h1>
                <p>Personalise your student budget, college days and app experience.</p>
              </div>
              <span>⚙️</span>
            </section>

            <section className="settings-panel settings-card">
              <div className="settings-card-heading"><span className="settings-icon">👤</span><div><h3>My Account</h3><p className="section-subtitle">Your signed-in account details.</p></div></div>
              <div className="settings-info-row"><span>Email address</span><strong>{user.email || 'Email not available'}</strong></div>
              <button className="small-action" type="button" onClick={async () => { if (!user.email) { alert('No email address is linked to this account.'); return } try { await sendPasswordResetEmail(auth, user.email); alert('Password reset email sent. Check your inbox.') } catch (error) { alert(error instanceof Error ? error.message : 'Could not send password reset email.') } }}>Send Password Reset Email</button>
              <button className="delete-btn settings-logout" type="button" onClick={() => signOut(auth)}>Logout</button>
            </section>

            <section className="settings-panel settings-card">
              <div className="settings-card-heading"><span className="settings-icon">💰</span><div><h3>Budget Preferences</h3><p className="section-subtitle">Set your regular college-day pocket money.</p></div></div>
              <form className="settings-inline-form" onSubmit={handleBudgetSave}>
                <label htmlFor="settings-daily-budget">Daily allowance (₹)</label>
                <input id="settings-daily-budget" type="number" min="1" step="1" value={newBudget} onChange={(e) => setNewBudget(e.target.value)} required />
                <button className="add-expense-btn" type="submit">Save Daily Budget</button>
              </form>
              <p className="settings-help">Current regular allowance: <strong>₹{budget.toLocaleString('en-IN')}</strong>. Special-day allowances are managed in College Calendar below.</p>
            </section>

            <section className="settings-panel settings-card">
              <div className="settings-card-heading"><span className="settings-icon">📅</span><div><h3>College Calendar</h3><p className="section-subtitle">Choose your college days and manage holidays.</p></div></div>
              <label htmlFor="college-start-date">College tracking start date</label>
              <input id="college-start-date" type="date" value={startDate} max={today} onChange={(e) => setStartDate(e.target.value)} />
              <div className="weekday-picker"><span className="settings-label">Weekly college days</span>{[{n:1,t:'Mon'},{n:2,t:'Tue'},{n:3,t:'Wed'},{n:4,t:'Thu'},{n:5,t:'Fri'},{n:6,t:'Sat'},{n:0,t:'Sun'}].map((day) => <label className="weekday-option" key={day.n}><input type="checkbox" checked={collegeDays.includes(day.n)} onChange={(e) => setCollegeDays((prev) => { if (e.target.checked) return [...prev, day.n]; if (prev.length <= 1) { alert('Select at least one college day.'); return prev } return prev.filter((d) => d !== day.n) })} />{day.t}</label>)}</div>
              <div className="settings-subsection"><h4>College holidays</h4><p className="settings-help">These dates will have zero regular allowance.</p><form className="holiday-form" onSubmit={addHoliday}><input type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} required /><button className="add-expense-btn" type="submit">+ Add Holiday</button></form>{holidays.length === 0 ? <p className="empty-message">No holidays added yet.</p> : <div className="holiday-list">{holidays.map((holiday) => <div className="holiday-item" key={holiday}><span>{holiday}</span><button type="button" className="delete-btn" onClick={() => removeHoliday(holiday)}>Remove</button></div>)}</div>}</div>
              <div className="settings-subsection"><h4>Special day allowance</h4><p className="settings-help">Add a one-time allowance for a weekend or holiday. It only applies to the selected date.</p><form className="holiday-form" onSubmit={handleSpecialBudgetSave}><input type="date" value={budgetDate} onChange={(e) => setBudgetDate(e.target.value)} required /><input type="number" min="0.01" step="0.01" placeholder="Allowance (₹)" value={newSpecialBudget} onChange={(e) => setNewSpecialBudget(e.target.value)} required /><button className="add-expense-btn" type="submit">+ Add Allowance</button></form>{Object.keys(specialBudgets).length === 0 ? <p className="empty-message">No special-day allowances added.</p> : <div className="holiday-list">{Object.entries(specialBudgets).sort(([a],[b]) => a.localeCompare(b)).map(([specialDate, specialAmount]) => <div className="holiday-item" key={specialDate}><span>{specialDate} · ₹{specialAmount.toLocaleString('en-IN')}</span><button type="button" className="delete-btn" onClick={() => removeSpecialBudget(specialDate)}>Remove</button></div>)}</div>}</div>
            </section>

            <section className="settings-panel settings-card">
              <div className="settings-card-heading"><span className="settings-icon">🏷️</span><div><h3>Expense Categories</h3><p className="section-subtitle">Manage the categories available when adding an expense.</p></div></div>
              <form className="settings-inline-form" onSubmit={(e) => { e.preventDefault(); const name = newCategory.trim(); if (!name) return; if (categories.some((item) => item.toLowerCase() === name.toLowerCase())) { alert('This category already exists.'); return } setCategories((prev) => [...prev, name]); setNewCategory('') }}><label htmlFor="new-category">Add a category</label><input id="new-category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="e.g. Printing" maxLength={30} /><button className="add-expense-btn" type="submit">Add Category</button></form>
              <div className="category-chip-list">{categories.map((item) => <div className="category-chip" key={item}><span>{item}</span><button type="button" aria-label={`Remove ${item}`} onClick={() => { if (expenses.some((expense) => expense.category === item)) { alert('This category is used by existing expenses, so it cannot be removed. You can keep it to preserve your history.'); return } if (categories.length <= 1) { alert('Keep at least one category.'); return } setCategories((prev) => prev.filter((categoryName) => categoryName !== item)); if (category === item) setCategory(categories.find((categoryName) => categoryName !== item) || 'Other'); if (categoryFilter === item) setCategoryFilter('All') }}>×</button></div>)}</div>
              <p className="settings-help">Categories already used in your expense history cannot be deleted, so old reports stay accurate.</p>
            </section>

            <section className="settings-panel settings-card">
              <div className="settings-card-heading"><span className="settings-icon">🔔</span><div><h3>Reminders & Notifications</h3><p className="section-subtitle">Optional browser alerts when you open POCKEXA.</p></div></div>
              <label className="settings-toggle"><span><strong>Daily expense reminder</strong><small>Remind me if I have not added today's expenses.</small></span><input type="checkbox" checked={dailyReminder} onChange={(e) => setDailyReminder(e.target.checked)} /></label>
              <label className="settings-toggle"><span><strong>Budget overspending alert</strong><small>Alert me when today's expenses exceed my allowance.</small></span><input type="checkbox" checked={budgetReminder} onChange={(e) => setBudgetReminder(e.target.checked)} /></label>
              <div className="notification-actions"><button className="small-action" type="button" onClick={async () => { if (typeof Notification === 'undefined') { setNotificationStatus('This browser does not support desktop notifications.'); return } const permission = await Notification.requestPermission(); setNotificationStatus(permission === 'granted' ? 'Notifications enabled. You can now receive reminders when POCKEXA is open.' : 'Notifications were not enabled. Check your browser permissions.') ; if (permission === 'granted') new Notification('POCKEXA notifications enabled', { body: 'You will receive enabled reminders when you open the app.' }) }}>Enable Browser Notifications</button><span className="settings-help">{notificationStatus || (typeof Notification === 'undefined' ? 'Browser notifications are not supported here.' : `Permission: ${Notification.permission}`)}</span></div>
            </section>

            <section className="settings-panel settings-card">
              <div className="settings-card-heading"><span className="settings-icon">🎨</span><div><h3>Appearance</h3><p className="section-subtitle">Choose how POCKEXA looks on this device.</p></div></div>
              <label className="settings-toggle"><span><strong>Dark mode</strong><small>Switch between light and dark appearance.</small></span><input type="checkbox" checked={darkMode} onChange={(e) => setDarkMode(e.target.checked)} /></label>
            </section>

            <section className="settings-panel settings-card">
              <div className="settings-card-heading"><span className="settings-icon">💾</span><div><h3>Data & Backup</h3><p className="section-subtitle">Keep your expense records safe. Download a backup or restore from a previous POCKEXA backup.</p></div></div>
              <div className="backup-actions"><button className="add-expense-btn" onClick={downloadBackup}>Download Backup</button><label className="add-expense-btn" style={{ cursor: 'pointer' }}>Restore Backup<input type="file" accept=".json,application/json" onChange={restoreBackup} style={{ display: 'none' }} /></label></div>
              <p className="settings-help">Your backup includes expenses, budgets, college holidays, special allowances and category preferences.</p>
            </section>

            <section className="settings-panel settings-card about-card">
              <div className="settings-card-heading"><span className="settings-icon">ℹ️</span><div><h3>About POCKEXA</h3><p className="section-subtitle">Your daily money tracker, made for college students.</p></div></div>
              <div className="settings-info-row"><span>Application</span><strong>POCKEXA</strong></div><div className="settings-info-row"><span>Version</span><strong>1.0.0</strong></div><div className="settings-info-row"><span>Tagline</span><strong>Your Daily Money Tracker</strong></div>
            </section>
          </>
        )}
      </main>

      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className={page === 'Dashboard' ? 'active' : ''}
          onClick={() => setPage('Dashboard')}
          aria-label="Dashboard"
        >
          <span>▦</span><small>Home</small>
        </button>
        <button
          type="button"
          className={page === 'Transactions' ? 'active' : ''}
          onClick={() => setPage('Transactions')}
          aria-label="Transactions"
        >
          <span>↗</span><small>Transactions</small>
        </button>
        <button
          type="button"
          className={page === 'Monthly Reports' ? 'active' : ''}
          onClick={() => setPage('Monthly Reports')}
          aria-label="Monthly Reports"
        >
          <span>◷</span><small>Reports</small>
        </button>
        <button
          type="button"
          className={page === 'My Savings' ? 'active' : ''}
          onClick={() => setPage('My Savings')}
          aria-label="My Savings"
        >
          <span>◎</span><small>Savings</small>
        </button>
        <button
          type="button"
          className={page === 'Settings' ? 'active' : ''}
          onClick={() => setPage('Settings')}
          aria-label="Settings"
        >
          <span>⚙</span><small>Settings</small>
        </button>
      </nav>
    </div>
  )
}

export default App