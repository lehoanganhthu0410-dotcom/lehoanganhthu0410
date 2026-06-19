const API_URL = "https://dummyjson.com/todos";

const todoForm = document.getElementById("todoForm");
const todoId = document.getElementById("todoId");
const todoInput = document.getElementById("todoInput");
const userIdInput = document.getElementById("userIdInput");
const completedInput = document.getElementById("completedInput");
const todoTableBody = document.getElementById("todoTableBody");
const message = document.getElementById("message");
const formTitle = document.getElementById("formTitle");
const btnSubmit = document.getElementById("btnSubmit");
const btnCancelEdit = document.getElementById("btnCancelEdit");
const btnReload = document.getElementById("btnReload");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const totalCount = document.getElementById("totalCount");
const doneCount = document.getElementById("doneCount");
const doingCount = document.getElementById("doingCount");

let todos = [];
let localId = 1000;

function setMessage(text, type = "") {
    message.textContent = text;
    message.className = `message ${type}`.trim();
}

async function request(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error("Không thể kết nối API. Vui lòng kiểm tra mạng hoặc chạy bằng Live Server.");
    }

    return response.json();
}

async function loadTodos() {
    try {
        setMessage("Đang tải dữ liệu...");
        const data = await request(`${API_URL}?limit=30`);
        todos = data.todos;
        renderTodos();
        setMessage("Tải dữ liệu thành công.", "success");
    } catch (error) {
        setMessage(error.message, "error");
    }
}

function renderTodos() {
    const keyword = searchInput.value.trim().toLowerCase();
    const status = statusFilter.value;

    let filteredTodos = todos.filter((item) => {
        const matchKeyword = item.todo.toLowerCase().includes(keyword);
        const matchStatus =
            status === "all" ||
            (status === "done" && item.completed) ||
            (status === "doing" && !item.completed);

        return matchKeyword && matchStatus;
    });

    todoTableBody.innerHTML = "";

    if (filteredTodos.length === 0) {
        todoTableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center; color:#64748b; padding:30px;">
                    Không có công việc phù hợp.
                </td>
            </tr>
        `;
    } else {
        filteredTodos.forEach((item) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${item.id}</td>
                <td class="todo-name">${escapeHTML(item.todo)}</td>
                <td>${item.userId}</td>
                <td>
                    <span class="badge ${item.completed ? "done" : "doing"}">
                        ${item.completed ? "Đã hoàn thành" : "Chưa hoàn thành"}
                    </span>
                </td>
                <td>
                    <div class="actions">
                        <button class="btn edit-btn" onclick="startEdit(${item.id})">Sửa</button>
                        <button class="btn delete-btn" onclick="deleteTodo(${item.id})">Xóa</button>
                    </div>
                </td>
            `;
            todoTableBody.appendChild(row);
        });
    }

    updateStats();
}

function updateStats() {
    const done = todos.filter((item) => item.completed).length;

    totalCount.textContent = todos.length;
    doneCount.textContent = done;
    doingCount.textContent = todos.length - done;
}

async function addTodo(todoData) {
    const createdTodo = await request(`${API_URL}/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(todoData),
    });

    // DummyJSON chỉ mô phỏng việc thêm mới, nên ta chủ động thêm vào mảng local để giao diện cập nhật ngay.
    const newTodo = {
        ...createdTodo,
        id: createdTodo.id || ++localId,
    };

    todos.unshift(newTodo);
    setMessage("Thêm công việc thành công.", "success");
}

async function updateTodo(id, todoData) {
    let updatedTodo;

    if (id <= 254) {
        updatedTodo = await request(`${API_URL}/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(todoData),
        });
    } else {
        // Các item vừa thêm ở giao diện chưa tồn tại thật trên server, nên chỉ sửa trong mảng local.
        updatedTodo = { id, ...todoData };
    }

    todos = todos.map((item) =>
        item.id === id
            ? {
                  ...item,
                  ...updatedTodo,
                  id,
              }
            : item
    );

    setMessage("Cập nhật công việc thành công.", "success");
}

async function deleteTodo(id) {
    const confirmed = confirm("Bạn có chắc chắn muốn xóa công việc này không?");
    if (!confirmed) return;

    try {
        if (id <= 254) {
            await request(`${API_URL}/${id}`, {
                method: "DELETE",
            });
        }

        todos = todos.filter((item) => item.id !== id);
        renderTodos();
        resetForm();
        setMessage("Xóa công việc thành công.", "success");
    } catch (error) {
        setMessage(error.message, "error");
    }
}

function startEdit(id) {
    const item = todos.find((todo) => todo.id === id);
    if (!item) return;

    todoId.value = item.id;
    todoInput.value = item.todo;
    userIdInput.value = item.userId;
    completedInput.value = String(item.completed);

    formTitle.textContent = "Cập nhật công việc";
    btnSubmit.textContent = "Lưu thay đổi";
    btnCancelEdit.classList.remove("hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
    todoForm.reset();
    todoId.value = "";
    userIdInput.value = 1;
    completedInput.value = "false";
    formTitle.textContent = "Thêm công việc mới";
    btnSubmit.textContent = "Thêm công việc";
    btnCancelEdit.classList.add("hidden");
}

function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

todoForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const todoData = {
        todo: todoInput.value.trim(),
        completed: completedInput.value === "true",
        userId: Number(userIdInput.value),
    };

    if (!todoData.todo) {
        setMessage("Bạn cần nhập tên công việc.", "error");
        return;
    }

    try {
        if (todoId.value) {
            await updateTodo(Number(todoId.value), todoData);
        } else {
            await addTodo(todoData);
        }

        renderTodos();
        resetForm();
    } catch (error) {
        setMessage(error.message, "error");
    }
});

btnCancelEdit.addEventListener("click", resetForm);
btnReload.addEventListener("click", loadTodos);
searchInput.addEventListener("input", renderTodos);
statusFilter.addEventListener("change", renderTodos);

document.addEventListener("DOMContentLoaded", loadTodos);
