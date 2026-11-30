export function deriveSprintTasks(activeProjects = []) {
  return activeProjects
    .flatMap((project) => project.tasks || [])
    .filter((task) => Boolean(task.in_weekly_sprint))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.id - b.id);
}

export function computeTotalExpenses(expenses = []) {
  const sum = expenses.reduce(
    (acc, expense) => acc + Number(expense.amount || 0),
    0
  );
  return Math.round(sum * 100) / 100;
}

function mapProjects(projects = [], mapper) {
  return projects.map((project) => mapper(project));
}

export function patchTaskInDashboard(prev, taskId, patch) {
  const updateProjectTasks = (project) => ({
    ...project,
    tasks: (project.tasks || []).map((task) =>
      task.id === taskId ? { ...task, ...patch } : task
    ),
  });

  const activeProjects = mapProjects(prev.active_projects, updateProjectTasks);
  const hibernationProjects = mapProjects(
    prev.hibernation_projects,
    updateProjectTasks
  );

  return {
    ...prev,
    active_projects: activeProjects,
    hibernation_projects: hibernationProjects,
    sprint_tasks: deriveSprintTasks(activeProjects),
  };
}

export function addTaskToDashboard(prev, projectId, task) {
  const appendTask = (project) => {
    if (project.id !== projectId) return project;
    const nextTasks = [...(project.tasks || []), task].sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0) || a.id - b.id
    );
    return { ...project, tasks: nextTasks };
  };

  const activeProjects = mapProjects(prev.active_projects, appendTask);
  const hibernationProjects = mapProjects(prev.hibernation_projects, appendTask);

  return {
    ...prev,
    active_projects: activeProjects,
    hibernation_projects: hibernationProjects,
    sprint_tasks: deriveSprintTasks(activeProjects),
  };
}

export function removeTaskFromDashboard(prev, taskId) {
  const stripTask = (project) => ({
    ...project,
    tasks: (project.tasks || []).filter((task) => task.id !== taskId),
  });

  const activeProjects = mapProjects(prev.active_projects, stripTask);
  const hibernationProjects = mapProjects(prev.hibernation_projects, stripTask);

  return {
    ...prev,
    active_projects: activeProjects,
    hibernation_projects: hibernationProjects,
    sprint_tasks: deriveSprintTasks(activeProjects),
  };
}

export function addRiskToDashboard(prev, projectId, risk) {
  const appendRisk = (project) =>
    project.id === projectId
      ? { ...project, risks: [...(project.risks || []), risk] }
      : project;

  return {
    ...prev,
    active_projects: mapProjects(prev.active_projects, appendRisk),
    hibernation_projects: mapProjects(prev.hibernation_projects, appendRisk),
  };
}

export function removeRiskFromDashboard(prev, riskId) {
  const stripRisk = (project) => ({
    ...project,
    risks: (project.risks || []).filter((risk) => risk.id !== riskId),
  });

  return {
    ...prev,
    active_projects: mapProjects(prev.active_projects, stripRisk),
    hibernation_projects: mapProjects(prev.hibernation_projects, stripRisk),
  };
}

export function patchWorkoutInDashboard(prev, workoutPatch) {
  return {
    ...prev,
    workout: {
      ...(prev.workout || {}),
      ...workoutPatch,
    },
  };
}

export function addExpenseToDashboard(prev, expense) {
  const expenses = [expense, ...(prev.expenses || [])];
  return {
    ...prev,
    expenses,
    total_expenses: computeTotalExpenses(expenses),
  };
}

export function removeExpenseFromDashboard(prev, expenseId) {
  const expenses = (prev.expenses || []).filter(
    (expense) => expense.id !== expenseId
  );
  return {
    ...prev,
    expenses,
    total_expenses: computeTotalExpenses(expenses),
  };
}

export function applySettingsToDashboard(prev, settings) {
  return {
    ...prev,
    settings,
  };
}

export function applyProjectUpdateToDashboard(prev, updatedProject) {
  const withoutTarget = (projects = []) =>
    projects.filter((project) => project.id !== updatedProject.id);

  const activeProjects = withoutTarget(prev.active_projects);
  const hibernationProjects = withoutTarget(prev.hibernation_projects);

  if (updatedProject.status === "ACTIVE") {
    activeProjects.push(updatedProject);
    activeProjects.sort((a, b) => a.id - b.id);
  } else if (updatedProject.status === "HIBERNATION") {
    hibernationProjects.push(updatedProject);
    hibernationProjects.sort((a, b) => a.id - b.id);
  }

  return {
    ...prev,
    active_projects: activeProjects,
    hibernation_projects: hibernationProjects,
    sprint_tasks: deriveSprintTasks(activeProjects),
  };
}

export function removeProjectFromDashboard(prev, projectId) {
  const activeProjects = (prev.active_projects || []).filter(
    (project) => project.id !== projectId
  );
  const hibernationProjects = (prev.hibernation_projects || []).filter(
    (project) => project.id !== projectId
  );

  return {
    ...prev,
    active_projects: activeProjects,
    hibernation_projects: hibernationProjects,
    sprint_tasks: deriveSprintTasks(activeProjects),
  };
}
