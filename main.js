(function () {
  const STORAGE_KEY = 'advanced_todos_v1'

  // DOM
  const form = document.getElementById('todo-form')

  const input = document.getElementById('todo-input')
  const deadlineInput = document.getElementById('todo-deadline')
  const categoryInput = document.getElementById('todo-category')
  const importantInput = document.getElementById('todo-important')

  const searchInput = document.getElementById('search-input')

  const todoList = document.getElementById('todo-list')
  const timelineList = document.getElementById('timeline-list')
  const todayList = document.getElementById('today-list')
  const calendarView = document.getElementById('calendar-view')

  const clearBtn = document.getElementById('clear-completed')

  const progressBar = document.getElementById('progress-bar')

  const themeToggle = document.getElementById('theme-toggle')

  const filterButtons = document.querySelectorAll('.filter-btn')

  let todos = []

  let currentFilter = 'all'

  // --------------------
  // Storage
  // --------------------

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)

      todos = raw ? JSON.parse(raw) : []
    } catch (e) {
      todos = []
    }
  }

  function save() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(todos)
    )
  }

  // --------------------
  // Utils
  // --------------------

  function formatDate(dateString) {
    if (!dateString) return '期限なし'

    const d = new Date(dateString)

    return d.toLocaleString('ja-JP', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function isExpired(deadline) {
    if (!deadline) return false

    return new Date(deadline) < new Date()
  }

  function getBadge(deadline) {
    if (!deadline) {
      return '<span class="badge bg-secondary">期限なし</span>'
    }

    const now = new Date()

    const d = new Date(deadline)

    const diff = d - now

    const day = 1000 * 60 * 60 * 24

    if (diff < 0) {
      return '<span class="badge bg-dark">期限切れ</span>'
    }

    if (diff < day) {
      return '<span class="badge bg-danger">今日まで</span>'
    }

    if (diff < day * 2) {
      return '<span class="badge bg-warning text-dark">明日</span>'
    }

    return '<span class="badge bg-secondary">予定</span>'
  }

  function getCategoryBadge(category) {
    const map = {
      英語: 'primary',
      数学: 'success',
      情報: 'warning',
      その他: 'secondary',
    }

    return `
      <span class="badge bg-${map[category]}">
        ${category}
      </span>
    `
  }

  // --------------------
  // Render
  // --------------------

  function render() {
    todoList.innerHTML = ''

    let filtered = [...todos]

    // Search
    const keyword = searchInput.value.trim()

    if (keyword) {
      filtered = filtered.filter((t) =>
        t.text.includes(keyword)
      )
    }

    // Filter
    if (currentFilter === 'active') {
      filtered = filtered.filter((t) => !t.done)
    }

    if (currentFilter === 'important') {
      filtered = filtered.filter((t) => t.important)
    }

    if (currentFilter === 'expired') {
      filtered = filtered.filter((t) =>
        isExpired(t.deadline)
      )
    }

    // Sort
    filtered.sort((a, b) => {
      if (!a.deadline) return 1
      if (!b.deadline) return -1

      return (
        new Date(a.deadline) -
        new Date(b.deadline)
      )
    })

    filtered.forEach((t) => {
      const li = document.createElement('li')

      li.className =
        'list-group-item d-flex justify-content-between align-items-start'

      const left = document.createElement('div')

      const top = document.createElement('div')

      top.className =
        'd-flex align-items-center gap-2 mb-1'

      const chk = document.createElement('input')

      chk.type = 'checkbox'

      chk.className = 'form-check-input'

      chk.checked = !!t.done

      chk.addEventListener('change', () =>
        toggleDone(t.id)
      )

      const label = document.createElement('span')

      label.innerHTML = `
        ${t.important ? '⭐' : ''}
        ${t.text}
      `

      if (t.done) {
        label.className =
          'text-decoration-line-through text-muted'
      }

      top.appendChild(chk)
      top.appendChild(label)

      const info = document.createElement('div')

      info.className = 'small text-muted'

      info.innerHTML = `
        ${getCategoryBadge(t.category)}
        ⏰ ${formatDate(t.deadline)}
        ${getBadge(t.deadline)}
      `

      left.appendChild(top)
      left.appendChild(info)

      const right = document.createElement('div')

      const del = document.createElement('button')

      del.className =
        'btn btn-outline-danger btn-sm'

      del.textContent = '削除'

      del.addEventListener('click', () =>
        removeTodo(t.id)
      )

      right.appendChild(del)

      li.appendChild(left)
      li.appendChild(right)

      todoList.appendChild(li)
    })

    renderTimeline()
    renderToday()
    renderProgress()
    renderCalendar()
  }

  // --------------------
  // Timeline
  // --------------------

  function renderTimeline() {
    timelineList.innerHTML = ''

    todos
      .filter((t) => !t.done)
      .sort((a, b) =>
        new Date(a.deadline) -
        new Date(b.deadline)
      )
      .forEach((t) => {
        const li = document.createElement('li')

        li.className =
          'list-group-item d-flex justify-content-between'

        li.innerHTML = `
          <div>
            ${t.important ? '⭐' : ''}
            ${t.text}
          </div>

          <div>
            ${getBadge(t.deadline)}
          </div>
        `

        timelineList.appendChild(li)
      })
  }

  // --------------------
  // Today
  // --------------------

  function renderToday() {
    todayList.innerHTML = ''

    const now = new Date()

    todos
      .filter((t) => {
        if (!t.deadline || t.done) return false

        const d = new Date(t.deadline)

        return (
          d.getDate() === now.getDate() &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        )
      })
      .forEach((t) => {
        const li = document.createElement('li')

        li.className = 'list-group-item'

        li.innerHTML = `
          ${t.important ? '⭐' : ''}
          ${t.text}
          ${getCategoryBadge(t.category)}
        `

        todayList.appendChild(li)
      })
  }

  // --------------------
  // Progress
  // --------------------

  function renderProgress() {
    const completed =
      todos.filter((t) => t.done).length

    const percent =
      todos.length === 0
        ? 0
        : Math.round(
            (completed / todos.length) * 100
          )

    progressBar.style.width = `${percent}%`

    progressBar.textContent = `${percent}%`
  }

  // --------------------
  // Calendar
  // --------------------

  function renderCalendar() {
    calendarView.innerHTML = ''

    const grouped = {}

    todos.forEach((t) => {
      if (!t.deadline) return

      const date = t.deadline.split('T')[0]

      if (!grouped[date]) {
        grouped[date] = []
      }

      grouped[date].push(t)
    })

    Object.keys(grouped)
      .sort()
      .forEach((date) => {
        const div = document.createElement('div')

        div.className = 'mb-3'

        const title = document.createElement('h5')

        title.textContent = date

        div.appendChild(title)

        grouped[date].forEach((t) => {
          const item = document.createElement('div')

          item.className = 'small mb-1'

          item.innerHTML = `
            ${t.important ? '⭐' : ''}
            ${t.text}
          `

          div.appendChild(item)
        })

        calendarView.appendChild(div)
      })
  }

  // --------------------
  // CRUD
  // --------------------

  function addTodo() {
    const text = input.value.trim()

    if (!text) return

    todos.unshift({
      id: Date.now().toString(),
      text,
      done: false,
      deadline: deadlineInput.value,
      category: categoryInput.value,
      important: importantInput.checked,
    })

    save()
    render()

    input.value = ''
    deadlineInput.value = ''
    importantInput.checked = false
  }

  function toggleDone(id) {
    todos = todos.map((t) =>
      t.id === id
        ? {
            ...t,
            done: !t.done,
          }
        : t
    )

    save()
    render()
  }

  function removeTodo(id) {
    todos = todos.filter((t) => t.id !== id)

    save()
    render()
  }

  function clearCompleted() {
    todos = todos.filter((t) => !t.done)

    save()
    render()
  }

  // --------------------
  // Events
  // --------------------

  form.addEventListener('submit', (e) => {
    e.preventDefault()

    addTodo()
  })

  clearBtn.addEventListener(
    'click',
    clearCompleted
  )

  searchInput.addEventListener(
    'input',
    render
  )

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter =
        btn.dataset.filter

      render()
    })
  })

  themeToggle.addEventListener('click', () => {
    const body = document.body

    const current =
      body.getAttribute('data-bs-theme')

    const next =
      current === 'dark'
        ? 'light'
        : 'dark'

    body.setAttribute(
      'data-bs-theme',
      next
    )

    themeToggle.textContent =
      next === 'dark' ? '☀️' : '🌙'
  })

  // --------------------
  // Init
  // --------------------

  load()
  render()
})()
