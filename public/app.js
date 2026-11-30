
const message = document.getElementById("message");

function showMessage(text, success = false) {
  message.textContent = text;
  message.style.color = success ? "green" : "red";
}

async function api(url, data = null, method = "POST") {
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin"
  };

  if (data) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(url, options);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result;
}

async function register() {
  try {
    const result = await api("/api/register", {
      name: document.getElementById("regName").value.trim(),
      email: document.getElementById("regEmail").value.trim(),
      password: document.getElementById("regPassword").value
    });

    showMessage(result.message + ". Please log in.", true);
  } catch (error) {
    showMessage(error.message);
  }
}

async function login() {
  try {
    const result = await api("/api/login", {
      email: document.getElementById("loginEmail").value.trim(),
      password: document.getElementById("loginPassword").value
    });

    document.getElementById("authSection").hidden = true;
    document.getElementById("dashboard").hidden = false;
    document.getElementById("welcome").textContent =
      "Welcome, " + result.name + "!";

    showMessage("Login successful!", true);
    await loadTickets();
  } catch (error) {
    showMessage(error.message);
  }
}

async function submitTicket() {
  try {
    const result = await api("/api/tickets", {
      title: document.getElementById("ticketTitle").value.trim(),
      description: document.getElementById("ticketDescription").value.trim(),
      priority: document.getElementById("ticketPriority").value
    });

    showMessage(result.message, true);

    document.getElementById("ticketTitle").value = "";
    document.getElementById("ticketDescription").value = "";

    await loadTickets();
  } catch (error) {
    showMessage(error.message);
  }
}

async function loadTickets() {
  try {
    const response = await fetch("/api/tickets", {
      credentials: "same-origin"
    });

    const tickets = await response.json();

    if (!response.ok) {
      throw new Error(tickets.message || "Could not load tickets");
    }

    const list = document.getElementById("ticketList");
    list.innerHTML = "";

    if (tickets.length === 0) {
      list.textContent = "No tickets submitted yet.";
      return;
    }

    tickets.forEach(ticket => {
      const card = document.createElement("div");
      card.className = "ticket";

      const title = document.createElement("h3");
      title.textContent = ticket.title;

      const description = document.createElement("p");
      description.textContent = ticket.description;

      const details = document.createElement("p");
      details.textContent =
        "Priority: " + ticket.priority +
        " | Status: " + ticket.status;

      card.append(title, description, details);
      list.appendChild(card);
    });
  } catch (error) {
    showMessage(error.message);
  }
}

async function logout() {
  try {
    await api("/api/logout");
    document.getElementById("dashboard").hidden = true;
    document.getElementById("authSection").hidden = false;
    document.getElementById("ticketList").innerHTML = "";
    showMessage("Logged out successfully.", true);
  } catch (error) {
    showMessage(error.message);
  }
}
