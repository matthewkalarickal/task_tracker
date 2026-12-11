
import { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [filter, setFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch tasks from the API when the app loads
  useEffect(() => {
    async function fetchTasks() {
      try {
        const response = await fetch(
          "https://jsonplaceholder.typicode.com/todos?_limit=10"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch tasks");
        }

        const data = await response.json();
        setTasks(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchTasks();
  }, []);

  // Add a new task
  async function addTask(event) {
    event.preventDefault();

    if (!newTask.trim()) return;

    try {
      const response = await fetch(
        "https://jsonplaceholder.typicode.com/todos",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: newTask.trim(),
            completed: false,
            userId: 1,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to create task");
      }

      const createdTask = await response.json();

      // Give the task a unique ID in our local app
      const newTaskObject = {
        ...createdTask,
        id: Date.now(),
      };

      // Add the API response to the task list
      setTasks((previousTasks) => [
        ...previousTasks,
        newTaskObject,
      ]);

      setNewTask("");
    } catch (err) {
      setError(err.message);
    }
  }

  // Mark a task complete or incomplete
  function toggleTask(id) {
    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );

    console.log("Clicked task ID:", id);
    console.log(
      "All task IDs:",
      tasks.map((task) => task.id)
    );
  }

  // Delete a task
  function deleteTask(id) {
    setTasks((previousTasks) =>
      previousTasks.filter((task) => task.id !== id)
    );
  }

  // Calculate task counts
  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  const incompleteCount = tasks.length - completedCount;

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    if (filter === "Completed") {
      return task.completed;
    }

    if (filter === "Incomplete") {
      return !task.completed;
    }

    return true;
  });

  return (
    <main className="app">
      <header>
        <h1>My Tasks</h1>
        <p>Small steps, consistent progress.</p>
      </header>

      <form onSubmit={addTask} className="task-form">
        <input
          value={newTask}
          onChange={(event) => setNewTask(event.target.value)}
          placeholder="What do you need to do?"
          aria-label="New task"
        />

        <button type="submit">Add task</button>
      </form>

      <p className="count">
        Total: {tasks.length} | Completed: {completedCount} |
        Incomplete: {incompleteCount}
      </p>

      <div className="filters">
        {["All", "Incomplete", "Completed"].map((option) => (
          <button
            key={option}
            type="button"
            className={filter === option ? "active" : ""}
            onClick={() => setFilter(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {loading && <p>Loading tasks...</p>}

      {error && <p className="error">Error: {error}</p>}

      {!loading && !error && (
        <>
          <ul className="task-list">
            {filteredTasks.map((task) => (
              <li key={task.id} className="task">
                <label>
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                  />

                  <span
                    className={
                      task.completed ? "completed" : ""
                    }
                  >
                    {task.title}
                  </span>
                </label>

                <button
                  type="button"
                  className="delete"
                  onClick={() => deleteTask(task.id)}
                  aria-label={`Delete ${task.title}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>

          {filteredTasks.length === 0 && (
            <p className="empty">No tasks to display.</p>
          )}
        </>
      )}
    </main>
  );
}

export default App;