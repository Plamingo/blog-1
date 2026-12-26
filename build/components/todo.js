import { mountHeader } from './header.js';

const STORAGE_KEY = 'wikinotion_todos_v1';
    
    let todos = loadTodos();
    let currentFilter = 'all'; // 'all' | 'active' | 'completed'
    let searchQuery = '';
    let editingId = null;
    
    // DOM 요소
    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoListEl = document.getElementById('todo-list');
    const todoEmptyEl = document.getElementById('todo-empty');
    const todoStatsEl = document.getElementById('todo-stats');
    const filterTabsEl = document.getElementById('filter-tabs');
    const clearCompletedBtn = document.getElementById('clear-completed-btn');
    const exportBtn = document.getElementById('export-btn');
    const importInput = document.getElementById('import-input');
    
    // 1. 공통 헤더 마운트 + 상단 검색창 연동
    mountHeader('#site-header', {
      onSearch: (query) => {
        searchQuery = query.trim().toLowerCase();
        render();
      },
    });
    
    // 2. localStorage 입출력
    function loadTodos() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    
    function saveTodos() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    }
    
    function createId() {
      return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    
    // 3. 상태 변경 함수
    function addTodo(text) {
      const trimmed = text.trim();
      if (!trimmed) return;
      todos.unshift({
        id: createId(),
        text: trimmed,
        completed: false,
        createdAt: new Date().toISOString(),
      });
      saveTodos();
      render();
    }
    
    function toggleTodo(id) {
      todos = todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
      saveTodos();
      render();
    }
    
    function updateTodoText(id, newText) {
      const trimmed = newText.trim();
      if (!trimmed) {
        deleteTodo(id);
        return;
      }
      todos = todos.map((t) => (t.id === id ? { ...t, text: trimmed } : t));
      editingId = null;
      saveTodos();
      render();
    }
    
    function deleteTodo(id) {
      todos = todos.filter((t) => t.id !== id);
      if (editingId === id) editingId = null;
      saveTodos();
      render();
    }
    
    // 4. JSON 내보내기 / 불러오기
    function exportTodosToJson() {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        todos,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `wikinotion-todos-${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    
    async function importTodosFromJson(file) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : parsed?.todos;
    
        if (!Array.isArray(list)) {
          alert('올바른 To-Do JSON 파일 형식이 아닙니다.');
          return;
        }
    
        const sanitized = list
          .filter((item) => item && typeof item.text === 'string' && item.text.trim())
          .map((item) => ({
            id: typeof item.id === 'string' && item.id ? item.id : createId(),
            text: item.text.trim(),
            completed: Boolean(item.completed),
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          }));
    
        if (!confirm(`총 ${sanitized.length}개의 항목을 불러와 현재 목록을 덮어쓸까요?`)) return;
    
        todos = sanitized;
        editingId = null;
        saveTodos();
        render();
      } catch {
        alert('JSON 파일을 읽는 중 오류가 발생했습니다.');
      } finally {
        importInput.value = '';
      }
    }
    
    // 5. 렌더링
    function renderFilterTabs() {
      filterTabsEl.querySelectorAll('button[data-filter]').forEach((btn) => {
        const active = btn.dataset.filter === currentFilter;
        btn.classList.toggle('bg-white', active);
        btn.classList.toggle('text-stone-900', active);
        btn.classList.toggle('shadow-sm', active);
        btn.classList.toggle('text-stone-600', !active);
      });
    }

    function render() {
      renderFilterTabs();

      const remainingCount = todos.filter((t) => !t.completed).length;
      todoStatsEl.textContent = `남은 할 일 ${remainingCount}개 / 전체 ${todos.length}개`;

      const filtered = todos.filter((t) => {
        const matchFilter =
          currentFilter === 'all' ||
          (currentFilter === 'active' && !t.completed) ||
          (currentFilter === 'completed' && t.completed);
        const matchSearch = !searchQuery || t.text.toLowerCase().includes(searchQuery);
        return matchFilter && matchSearch;
      });

      todoListEl.replaceChildren();

      if (filtered.length === 0) {
        todoEmptyEl.classList.remove('hidden');
        todoEmptyEl.textContent = searchQuery
          ? `"${searchQuery}"에 해당하는 할 일이 없습니다.`
          : '등록된 할 일이 없습니다.';
        return;
      }

      todoEmptyEl.classList.add('hidden');

      filtered.forEach((todo) => {
        const li = document.createElement('li');
        li.className = 'flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50/80 transition-colors';
    
        // 체크박스
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = todo.completed;
        checkbox.ariaLabel = `${todo.text} 완료 표시`;
        checkbox.className = 'w-4 h-4 accent-stone-900 cursor-pointer shrink-0';
        checkbox.addEventListener('change', () => toggleTodo(todo.id));

        li.appendChild(checkbox);

        // 텍스트 또는 인라인 수정 입력창
        if (editingId === todo.id) {
          const editInput = document.createElement('input');
          editInput.type = 'text';
          editInput.value = todo.text;
          editInput.className = 'flex-1 px-2.5 py-1 text-sm border border-stone-400 rounded-md outline-none focus:border-stone-900';

          editInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') updateTodoText(todo.id, editInput.value);
            if (e.key === 'Escape') {
              editingId = null;
              render();
            }
          });
          editInput.addEventListener('blur', () => updateTodoText(todo.id, editInput.value));

          li.appendChild(editInput);
          queueMicrotask(() => editInput.focus());
        } else {
          const span = document.createElement('span');
          span.textContent = todo.text;
          span.className = `flex-1 text-sm break-all ${
            todo.completed ? 'line-through text-stone-400' : 'text-stone-800'
          }`;
          span.addEventListener('dblclick', () => {
            editingId = todo.id;
            render();
          });
          li.appendChild(span);
        }
    
        // 수정 / 삭제 버튼
        const actions = document.createElement('div');
        actions.className = 'flex items-center gap-2 shrink-0 text-xs';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.textContent = '수정';
        editBtn.className = 'text-stone-400 hover:text-stone-800 cursor-pointer';
        editBtn.addEventListener('click', () => {
          editingId = todo.id;
          render();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.textContent = '삭제';
        delBtn.className = 'text-stone-400 hover:text-red-600 cursor-pointer';
        delBtn.addEventListener('click', () => deleteTodo(todo.id));

        actions.append(editBtn, delBtn);
        li.appendChild(actions);
        todoListEl.appendChild(li);
      });
    }
    
    // 6. 이벤트 바인딩
    todoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      addTodo(todoInput.value);
      todoInput.value = '';
      todoInput.focus();
    });

    filterTabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      currentFilter = btn.dataset.filter;
      render();
    });

    clearCompletedBtn.addEventListener('click', () => {
      if (!todos.some((t) => t.completed)) return;
      todos = todos.filter((t) => !t.completed);
      saveTodos();
      render();
    });

    exportBtn.addEventListener('click', exportTodosToJson);

    importInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importTodosFromJson(file);
    });

    // 초기 렌더링
    render();