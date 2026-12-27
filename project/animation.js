const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");

menuButton?.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!open));
    navLinks?.classList.toggle("open");
});

navLinks?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
    });
});

document.querySelectorAll(".command-row").forEach((row) => {
    row.addEventListener("click", async () => {
        const command = row.dataset.command || "";

        try {
            await navigator.clipboard.writeText(command);
        } catch {
            const textarea = document.createElement("textarea");
            textarea.value = command;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            textarea.remove();
        }

        const label = row.querySelector(".copy-label");
        if (label) label.innerHTML = "Copied <span>&#10003;</span>";
        showToast("Command copied!");
        setTimeout(() => {
            if (label) label.innerHTML = "Copy <span>⧉</span>";
        }, 1600);
    });
});

const revealItems = document.querySelectorAll(
    ".section-heading, .concept-card, .workflow-copy, .workflow-board, .command-row, .final-cta"
);
revealItems.forEach((item) => item.classList.add("reveal"));

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

revealItems.forEach((item) => revealObserver.observe(item));

const cursorGlow = document.querySelector(".cursor-glow");
window.addEventListener("pointermove", (event) => {
    cursorGlow?.style.setProperty("--cursor-x", `${event.clientX}px`);
    cursorGlow?.style.setProperty("--cursor-y", `${event.clientY}px`);
});

document.querySelectorAll(".concept-card, .stage, .terminal-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${y * -4}deg) rotateY(${x * 4}deg) translateY(-3px)`;
    });
    card.addEventListener("pointerleave", () => {
        card.style.transform = "";
    });
});

const toast = document.getElementById("toast");
let toastTimer;
function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

const themeToggle = document.querySelector(".theme-toggle");
const savedTheme = localStorage.getItem("gitseekho-theme");
if (savedTheme === "dark") document.body.classList.add("dark-theme");

themeToggle?.addEventListener("click", () => {
    document.body.classList.toggle("dark-theme");
    const dark = document.body.classList.contains("dark-theme");
    localStorage.setItem("gitseekho-theme", dark ? "dark" : "light");
    const icon = themeToggle.querySelector(".theme-icon");
    if (icon) icon.innerHTML = dark ? "&#9728;" : "&#9789;";
    showToast(dark ? "Dark mode on" : "Light mode on");
});

const scrollProgress = document.querySelector(".scroll-progress span");
const backToTop = document.getElementById("back-to-top");
function updatePageChrome() {
    const height = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress) {
        scrollProgress.style.width = `${height > 0 ? (window.scrollY / height) * 100 : 0}%`;
    }
    backToTop?.classList.toggle("show", window.scrollY > 700);
}
window.addEventListener("scroll", updatePageChrome, { passive: true });
backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

const sectionLinks = [...document.querySelectorAll(".nav-links a")];
const sections = sectionLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            sectionLinks.forEach((link) => {
                link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
            });
        }
    });
}, { rootMargin: "-35% 0px -55% 0px" });
sections.forEach((section) => navObserver.observe(section));

const gitForm = document.getElementById("git-form");
const gitInput = document.getElementById("git-input");
const practiceOutput = document.getElementById("practice-output");
const completedSteps = new Set(JSON.parse(localStorage.getItem("gitseekho-steps") || "[]"));

function appendOutput(command, response, type = "") {
    practiceOutput?.insertAdjacentHTML(
        "beforeend",
        `<p class="${type}"><span class="prompt">~</span> ${escapeHtml(command)}</p><p>${escapeHtml(response)}</p>`
    );
    if (practiceOutput) practiceOutput.scrollTop = practiceOutput.scrollHeight;
}

function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
}

function updateProgress() {
    const percent = Math.round((completedSteps.size / 4) * 100);
    const lessonProgress = document.getElementById("lesson-progress");
    const progressValue = document.getElementById("progress-value");
    if (lessonProgress) lessonProgress.style.width = `${percent}%`;
    if (progressValue) progressValue.textContent = `${percent}%`;
    document.querySelectorAll(".lesson-checks button").forEach((button) => {
        button.classList.toggle("done", completedSteps.has(button.dataset.step));
    });
    localStorage.setItem("gitseekho-steps", JSON.stringify([...completedSteps]));
}

gitForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const command = gitInput.value.trim();
    gitInput.value = "";
    if (!command) return;

    if (command === "git init") {
        appendOutput(command, "Initialized empty Git repository.", "success");
        completedSteps.add("init");
    } else if (command === "git add ." || command === "git add") {
        appendOutput(command, "Changes added to the staging area.", "success");
        completedSteps.add("add");
    } else if (command.startsWith("git commit")) {
        appendOutput(command, 'Created commit: "First commit".', "success");
        completedSteps.add("commit");
    } else if (command.startsWith("git push")) {
        appendOutput(command, "Successfully pushed changes to origin/main.", "success");
        completedSteps.add("push");
    } else if (command === "git status") {
        appendOutput(command, "On branch main — working tree clean.");
    } else if (command === "clear") {
        if (practiceOutput) practiceOutput.innerHTML = "";
        return;
    } else {
        appendOutput(
            command,
            "Command nahi samjhi. Available: git init, git add ., git commit -m, git push, git status",
            "error"
        );
    }
    updateProgress();
});
updateProgress();

document.querySelectorAll(".lesson-checks button").forEach((button) => {
    button.addEventListener("click", () => {
        completedSteps.add(button.dataset.step);
        updateProgress();
        showToast("Lesson progress saved");
    });
});

document.querySelectorAll(".roadmap-card").forEach((card) => {
    const key = `roadmap-${card.dataset.roadmap}`;
    if (localStorage.getItem(key) === "done") card.classList.add("complete");
    card.querySelector("button")?.addEventListener("click", () => {
        card.classList.toggle("complete");
        localStorage.setItem(key, card.classList.contains("complete") ? "done" : "pending");
        showToast(card.classList.contains("complete") ? "Roadmap step complete" : "Marked incomplete");
    });
});

const commandSearch = document.getElementById("command-search");
commandSearch?.addEventListener("input", () => {
    const query = commandSearch.value.toLowerCase();
    document.querySelectorAll(".command-row").forEach((row) => {
        row.hidden = !row.textContent.toLowerCase().includes(query);
    });
});

document.getElementById("download-cheatsheet")?.addEventListener("click", () => {
    const text = "GitSeekho Cheatsheet\n\ngit init\ngit status\ngit add .\ngit commit -m \"message\"\ngit push origin main\ngit pull\ngit switch -c branch-name\ngit merge branch-name\ngit stash\ngit log --oneline\ngit reflog";
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "gitseekho-cheatsheet.txt";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Cheatsheet downloaded");
});

const quiz = [
    { question: "Kaunsi command new commit banati hai?", options: ["git add", 'git commit -m "msg"', "git push"], answer: 1 },
    { question: "Remote changes local project mein lane ke liye?", options: ["git pull", "git clone", "git status"], answer: 0 },
    { question: "Nayi branch banakar switch karne ka command?", options: ["git merge", "git switch -c feature", "git stash"], answer: 1 }
];
let quizIndex = 0;
let quizScore = 0;
const quizQuestion = document.getElementById("quiz-question");
const quizOptions = document.getElementById("quiz-options");
const quizCount = document.getElementById("quiz-count");
const quizProgress = document.getElementById("quiz-progress");
const quizNext = document.getElementById("quiz-next");

function renderQuiz() {
    const item = quiz[quizIndex];
    if (quizCount) quizCount.textContent = `Question ${quizIndex + 1} of ${quiz.length}`;
    if (quizProgress) quizProgress.style.width = `${((quizIndex + 1) / quiz.length) * 100}%`;
    if (quizQuestion) quizQuestion.textContent = item.question;
    if (quizOptions) quizOptions.innerHTML = "";
    if (quizNext) quizNext.hidden = true;

    item.options.forEach((option, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = option;
        button.addEventListener("click", () => {
            if (!quizOptions) return;
            [...quizOptions.children].forEach((child) => child.disabled = true);
            if (index === item.answer) {
                button.classList.add("correct");
                quizScore++;
            } else {
                button.classList.add("wrong");
                quizOptions.children[item.answer]?.classList.add("correct");
            }
            if (quizNext) {
                quizNext.hidden = false;
                quizNext.innerHTML = quizIndex === quiz.length - 1
                    ? "See result <span>&rarr;</span>"
                    : "Next question <span>&rarr;</span>";
            }
        });
        quizOptions?.appendChild(button);
    });
}

quizNext?.addEventListener("click", () => {
    quizIndex++;
    if (quizIndex < quiz.length) {
        renderQuiz();
    } else {
        if (quizCount) quizCount.textContent = "Quiz complete";
        if (quizProgress) quizProgress.style.width = "100%";
        if (quizQuestion) quizQuestion.textContent = `Aapne ${quizScore}/${quiz.length} answers correct kiye!`;
        if (quizOptions) quizOptions.innerHTML = "";
        quizNext.hidden = true;
        showToast(quizScore === quiz.length ? "Perfect Git score!" : "Progress saved - keep learning!");
    }
});
renderQuiz();