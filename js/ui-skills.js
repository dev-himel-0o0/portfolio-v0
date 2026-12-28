/* Skills explorer: connect each selected technology to real project evidence. */
function initSkills() {
  var explorer = document.querySelector(".skills-explorer");
  if (!explorer || typeof SKILL_GROUPS === "undefined") return;

  var buttons = Array.prototype.slice.call(
    explorer.querySelectorAll("[data-skill]"),
  );
  var title = explorer.querySelector(".skill-evidence-name");
  var count = explorer.querySelector(".skill-evidence-count");
  var list = explorer.querySelector(".skill-project-list");
  if (!buttons.length || !title || !count || !list) return;

  var skills = {};
  SKILL_GROUPS.forEach(function (group) {
    group.skills.forEach(function (skill) {
      skills[skill.id] = skill;
    });
  });

  function select(button, focus) {
    var skill = skills[button.getAttribute("data-skill")];
    if (!skill) return;

    buttons.forEach(function (option) {
      var selected = option === button;
      option.setAttribute("aria-pressed", selected ? "true" : "false");
      option.tabIndex = selected ? 0 : -1;
    });

    title.textContent = skill.name;
    count.textContent =
      skill.projects.length +
      (skill.projects.length === 1 ? " project" : " projects");
    list.replaceChildren();

    skill.projects.forEach(function (projectId) {
      var project = SKILL_PROJECTS[projectId];
      if (!project) return;

      var item = document.createElement("li");
      var link = document.createElement("a");
      var copy = document.createElement("span");
      var name = document.createElement("strong");
      var description = document.createElement("span");
      var arrow = document.createElement("span");

      link.className = "skill-project-link";
      link.href = project.href;
      if (project.href.indexOf("https://") === 0) {
        link.target = "_blank";
        link.rel = "noopener";
        link.setAttribute(
          "aria-label",
          project.title + " (opens in a new tab)",
        );
      }
      copy.className = "skill-project-copy";
      name.className = "skill-project-name";
      name.textContent = project.title;
      description.className = "skill-project-description";
      description.textContent = project.description;
      arrow.className = "skill-project-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = project.href.indexOf("https://") === 0 ? "↗" : "→";

      copy.append(name, description);
      link.append(copy, arrow);
      item.appendChild(link);
      list.appendChild(item);
    });

    if (focus) button.focus();
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      select(button, false);
    });
    button.addEventListener("keydown", function (event) {
      var direction = 0;
      if (event.key === "ArrowRight" || event.key === "ArrowDown")
        direction = 1;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") direction = -1;
      if (!direction) return;
      event.preventDefault();
      var index = buttons.indexOf(button);
      var next = buttons[(index + direction + buttons.length) % buttons.length];
      select(next, true);
    });
  });

  var initial = buttons.find(function (button) {
    return button.getAttribute("aria-pressed") === "true";
  });
  select(initial || buttons[0], false);
}
