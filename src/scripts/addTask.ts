// Handle Recurring Hide/Show
const isRecurring = document.getElementById('recurring-state') as HTMLInputElement;
const recurringFields = document.querySelectorAll('.recurring-fields');

function updateRecurringState() {
    const isChecked = isRecurring.checked;

    recurringFields.forEach((field) => {
        const el = field as HTMLElement;
        el.style.display = isChecked ? 'flex' : 'none';
    });
}

updateRecurringState();
isRecurring?.addEventListener('change', updateRecurringState);


// Form Submission
// Buttons
const cancelButton = document.getElementById('cancel-button');
const addButton = document.getElementById('add-button');

// Data
const taskName = document.getElementById('task-name') as HTMLInputElement;
const taskPriority = document.getElementById('task-priority') as HTMLSelectElement | null;
const taskDueDate = document.getElementById('task-due-date') as HTMLInputElement;
const taskDueTime = document.getElementById('task-due-time') as HTMLInputElement;
const taskTime = document.getElementById('task-time') as HTMLInputElement;
const recurringTime = document.getElementById('recurring-time') as HTMLSelectElement | null;

function allFieldsFilled() : boolean {
    let isValid = true;

    if (!taskName?.value || taskName.value.trim() === "") isValid = false;
    if (!taskPriority?.value) isValid = false;
    if (!taskDueDate?.value) isValid = false;
    if (!taskDueTime?.value) isValid = false;
    if (!taskTime?.value) isValid = false;

    if (isRecurring?.checked) {
        if (!recurringTime?.value) isValid = false;
    }

    return isValid;
}

cancelButton?.addEventListener('click', () => {
    if(confirm("Are you sure you want to discard?")) {
        window.location.href = "/dashboard";
    }
})

addButton?.addEventListener('click', async (e) => {
    e.preventDefault();

    // Check fields are filled
    if (!allFieldsFilled()) {
        alert("All fields must be filled in!");
        return;
    }

    // Get data into right schema
    const taskData = {
        name: taskName.value,
        priority: taskPriority?.selectedIndex,
        dueDate: taskDueDate.value,
        dueTime: taskDueTime.value,
        durationHours: parseFloat(taskTime.value),
        isRecurring: isRecurring?.checked,
        frequency: isRecurring?.checked ? recurringTime?.selectedIndex : -1,
    };

    // Submit to API
    try {
        const response = await fetch('/api/tasks/submit-task', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData),
        });

        const result = await response.json() as { success?: boolean; error?: string; workerResult?: any };

        if (!response.ok) {
            throw new Error(result.error || 'Failed to add task');
        }

        //alert("Task added!"); // Todo: replace this with something nicer
        alert(`Success! Worker received task: "${result.workerResult?.receivedTask}"`);
        window.location.href = "/dashboard";
    } catch (error: any) {
        console.error("Error submitting task: ", error);
        alert(`Error: ${error.message}`); // Todo: replace this with something nicer
    }
});