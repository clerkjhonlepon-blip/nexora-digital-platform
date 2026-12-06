
/* =================================
   NEXORA DIGITAL PLATFORM
   MAIN JAVASCRIPT
================================= */

// 1. SUPABASE CONNECTION

const SUPABASE_URL = "ymopemexswbvkvpeqres";
const SUPABASE_KEY = " eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inltb3BlbWV4c3didmt2cGVxcmVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0NTkwNTksImV4cCI6MjExMjAzNTA1OX0.zb0E_y_x6nLgelEKI6ktJ3Dmd9CRD0RIJz90x8uMNpc";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


// 2. PAGE NAVIGATION

const pages = [
  "loginPage",
  "registerPage",
  "dashboardPage",
  "profilePage",
  "gamePage",
  "walletPage"
];

function showPage(pageId) {
  pages.forEach(id => {
    document.getElementById(id)
      .classList.toggle("hidden", id !== pageId);
  });
}

function notify(message) {
  alert(message);
}


// 3. LOGIN AND REGISTER NAVIGATION

document.getElementById("showRegister").onclick = e => {
  e.preventDefault();
  showPage("registerPage");
};

document.getElementById("showLogin").onclick = e => {
  e.preventDefault();
  showPage("loginPage");
};


// 4. REGISTER ACCOUNT

document.getElementById("registerForm")
.addEventListener("submit", async e => {
  e.preventDefault();

  const username =
    document.getElementById("registerUsername").value.trim();

  const email =
    document.getElementById("registerEmail").value.trim();

  const password =
    document.getElementById("registerPassword").value;

  if (!username || password.length < 8) {
    return notify("Please enter a username and valid password.");
  }

  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: {
      data: { username }
    }
  });

  if (error) {
    return notify(error.message);
  }

  if (data.session) {
    await loadDashboard();
  } else {
    notify("Registration successful! Check your email to verify your account.");
    showPage("loginPage");
  }
});


// 5. LOGIN ACCOUNT

document.getElementById("loginForm")
.addEventListener("submit", async e => {
  e.preventDefault();

  const email =
    document.getElementById("loginEmail").value.trim();

  const password =
    document.getElementById("loginPassword").value;

  const { error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    return notify(error.message);
  }

  await loadDashboard();
});


// 6. LOAD USER DASHBOARD

let currentUser = null;

async function loadDashboard() {

  const { data: authData, error: authError } =
    await db.auth.getUser();

  if (authError || !authData.user) {
    showPage("loginPage");
    return;
  }

  currentUser = authData.user;

  const { data: profile, error } = await db
    .from("profiles")
    .select("username, points")
    .eq("user_id", currentUser.id)
    .single();

  if (error) {
    notify("Profile loading error: " + error.message);
    return;
  }

  const { data: wallet, error: walletError } = await db
    .from("wallets")
    .select("balance_points")
    .eq("user_id", currentUser.id)
    .single();

  if (walletError) {
    notify("Wallet loading error: " + walletError.message);
    return;
  }

  document.getElementById("welcomeName").textContent =
    profile.username || "User";

  document.getElementById("pointsDisplay").textContent =
    profile.points || 0;

  document.getElementById("walletDisplay").textContent =
    wallet.balance_points || 0;

  document.getElementById("profileUsername").textContent =
    profile.username || "User";

  document.getElementById("profileEmail").textContent =
    currentUser.email || "";

  document.getElementById("walletBalance").textContent =
    wallet.balance_points + " Points";

  showPage("dashboardPage");
}


// 7. DASHBOARD NAVIGATION

document.getElementById("profileButton").onclick = () => {
  showPage("profilePage");
};

document.getElementById("gameButton").onclick = () => {
  showPage("gamePage");
  loadQuestion();
};

document.getElementById("walletButton").onclick = async () => {
  await loadDashboard();
  showPage("walletPage");
};


// 8. BACK BUTTONS

document.querySelectorAll(".backButton")
.forEach(button => {
  button.onclick = () => showPage("dashboardPage");
});


// 9. MATCH AND TYPE GAME

let currentQuestion = null;

async function loadQuestion() {

  document.getElementById("gameMessage").textContent =
    "Loading question...";

  document.getElementById("gameAnswer").value = "";

  const { data, error } = await db
    .from("game_questions")
    .select("id, question")
    .eq("is_active", true)
    .limit(100);

  if (error || !data || data.length === 0) {
    document.getElementById("gameMessage").textContent =
      "No questions available.";
    return;
  }

  const randomIndex = Math.floor(Math.random() * data.length);

  currentQuestion = data[randomIndex];

  const combination = currentQuestion.question
    .replace("Type this code: ", "");

  document.getElementById("gameQuestion").textContent =
    combination;

  document.getElementById("gameMessage").textContent =
    "Type the exact combination.";
}


// 10. SUBMIT GAME ANSWER

document.getElementById("submitAnswer")
.addEventListener("click", async () => {

  if (!currentQuestion) {
    return notify("Please load a question first.");
  }

  const answer =
    document.getElementById("gameAnswer").value.trim();

  if (!answer) {
    return notify("Please enter your answer.");
  }

  const button = document.getElementById("submitAnswer");

  button.disabled = true;

  const { data, error } = await db.rpc(
    "nexora_submit_answer",
    {
      p_question_id: currentQuestion.id,
      p_answer: answer
    }
  );

  button.disabled = false;

  if (error) {
    return notify(error.message);
  }

  if (data.correct) {
    document.getElementById("gameMessage").textContent =
      data.message || "Correct! +1 point earned.";
  } else {
    document.getElementById("gameMessage").textContent =
      "Incorrect answer. Try another question.";
  }

  currentQuestion = null;

  await loadDashboard();
});


// 11. DEMO CASH-IN REQUEST

document.getElementById("cashInButton").onclick =
  async () => {

    const amount = Number(
      prompt("Enter demo points amount:")
    );

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return notify("Enter a valid positive amount.");
    }

    const { error } = await db
      .from("wallet_requests")
      .insert({
        user_id: currentUser.id,
        request_type: "cash_in",
        amount_points: amount
      });

    if (error) {
      return notify(error.message);
    }

    notify("Demo cash-in request submitted.");
  };


// 12. DEMO CASH-OUT REQUEST

document.getElementById("cashOutButton").onclick =
  async () => {

    const amount = Number(
      prompt("Enter demo points amount:")
    );

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return notify("Enter a valid positive amount.");
    }

    const { data: wallet, error: walletError } = await db
      .from("wallets")
      .select("balance_points")
      .eq("user_id", currentUser.id)
      .single();

    if (walletError) {
      return notify(walletError.message);
    }

    if (amount > wallet.balance_points) {
      return notify("Insufficient demo points.");
    }

    const { error } = await db
      .from("wallet_requests")
      .insert({
        user_id: currentUser.id,
        request_type: "cash_out",
        amount_points: amount
      });

    if (error) {
      return notify(error.message);
    }

    notify("Demo cash-out request submitted. No points have been withdrawn.");
  };


// 13. LOGOUT

document.getElementById("logoutButton").onclick =
  async () => {

    const { error } = await db.auth.signOut();

    if (error) {
      return notify(error.message);
    }

    currentUser = null;
    showPage("loginPage");

    notify("Successfully logged out.");
  };


// 14. CHECK EXISTING SESSION

db.auth.onAuthStateChange((event, session) => {

  if (event === "SIGNED_IN" && session) {
    loadDashboard();
  }

  if (event === "SIGNED_OUT") {
    currentUser = null;
    showPage("loginPage");
  }

});


// 15. INITIAL PAGE

(async function initialize() {

  const { data } = await db.auth.getSession();

  if (data.session) {
    await loadDashboard();
  } else {
    showPage("loginPage");
  }

})();
