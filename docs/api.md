# Front End API

## Authentication Endpoint

<details>
 <summary><code>GET</code> <code><b>/auth/google</b></code> <code>(generates OAuth2 url required for google)</code></summary>

##### Parameters
> | name      | type | data type | description |
> |-----------|------|-----------|-------------|
> | None      |      |           |             |

##### Responses

> | http code                  | content-type | response |
> |----------------------------|--------------|----------|
>  | None (Redriects Instead)  | N/A          | N/A      |

</details>


---

<details>
 <summary><code>GET</code> <code><b>/auth/google-callback</b></code> <code>(callback from Google OAuth2 flow)</code></summary>

##### Parameters
> | name  | type     | data type | description                                     |
> |-------|----------|-----------|-------------------------------------------------|
> | error | optional | string    | only returned if OAuth2 errors                  |
>  | code | optional | string    | returned if successful (along with some others) |

##### Responses

> | http code | content-type       | response                                            |
> |-----------|--------------------|-----------------------------------------------------|
> | `400`     | `application/json` | Google OAuth Error: `${error}`                      |
> | `400`     | `application/json` | Did not recieve a code from Google OAuth2           |
> | `400`     | `application/json` | Invalid state                                       |
> | `401`     | `application/json` | Unauthorised                                        |
> | `500`     | `application/json` | Missing `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET`|
> | `500`     | `application/json` | Token exchange failed                               |
> | `302`     | redirect           | Redirects back to calendar connect page             |

</details>

---

<details>
 <summary><code>POST</code> <code><b>/auth/register</b></code> <code>(Register endpoing to contact Supabase Auth)</code></summary>

##### Parameters
> | name     | type     | data type         | description            |
> |----------|----------|-------------------|------------------------|
> | None      |   |        |  |

##### Responses

> | http code | content-type       | response                   |
> |-----------|--------------------|----------------------------|
> | `500`     | `application/json` | `error.message`            |
> | `302`     | `none`             | Redirects to confirm-email |

</details>

---

<details>
 <summary><code>POST</code> <code><b>/auth/signin</b></code> <code>(Sign In to Supabase Auth & OmniTask)</code></summary>

##### Parameters
> | name     | type     | data type         | description            |
> |----------|----------|-------------------|------------------------|
> | email    | required | FormData (string) | Users entered email    |
> | password | required | FormData (string) | Users entered password |

##### Responses

> | http code | content-type       | response               |
> |-----------|--------------------|------------------------|
> | `500`     | `application/json` | `error.message`        |
> | `302`     | `none`             | Redirects to dashboard |

</details>

---

<details>
 <summary><code>POST</code> <code><b>/auth/signout</b></code> <code>(Sign Out of Supabase Auth & OmniTask)</code></summary>

##### Parameters
> | name     | type     | data type         | description            |
> |----------|----------|-------------------|------------------------|
> | email    | required | FormData (string) | Users entered email    |
> | password | required | FormData (string) | Users entered password |

##### Responses

> | http code | content-type       | response             |
> |-----------|--------------------|----------------------|
> | `500`     | `application/json` | `error.message`      |
> | `302`     | `none`             | Redirects to signing |

</details>

---

## Calendar

<details>
 <summary><code>GET</code> <code><b>/calendar/google-events?from={from}&to={to}</b></code> <code>(Get Events from Google Calendar)</code></summary>

##### Parameters
> | name | type     | data type | description             |
> |------|----------|-----------|-------------------------|
> | from | required | string    | Time to get events from |
> | to   | required | string    | Time to get events to   |

##### Responses

> | http code | content-type       | response                                                 |
> |-----------|--------------------|----------------------------------------------------------|
> | `401`     | `application/json` | Unauthorized                                             |
> | `400`     | `application/json` | An Error Occurred                                        |
> | `502`     | `application/json` | Error getting Google Calendar events: `${resJson.error}` |
> | `200`     | `application/json` | List of Events                                           |

</details>

---

<details>
 <summary><code>GET</code> <code><b>/calendar/google-free-busy</b></code> <code>(Get Busy Blocks from Google Calendar)</code></summary>

##### Parameters
> | name   | type     | data type      | description                        |
> |--------|----------|----------------|------------------------------------|
> | params | required | FreeBusyParams | Wrapper of data expected by google |

##### Responses

> | http code | content-type       | response                                    |
> |-----------|--------------------|---------------------------------------------|
> | `400`     | `application/json` | Missing Body                                |
> | `500`     | `application/json` | Missing SUPABASE_URL or SUPABASE_SECRET_KEY |
> | `500`     | `application/json` | Failed to get busy slots                    |
> | `200`     | `application/json` | List of Busy Slots                          |

</details>

---

## Tasks

<details>
 <summary><code>PATCH</code> <code><b>/tasks/complete-task</b></code> <code>(Completes a task on supabase)</code></summary>

##### Parameters
> | name      | type     | data type | description                  |
> |-----------|----------|-----------|------------------------------|
> | taskId    | required | string    | The ID of the task to update |
> | completed | required | boolean   | The state to update it to    |

##### Responses

> | http code | content-type       | response                                               |
> |-----------|--------------------|--------------------------------------------------------|
> | `401`     | `application/json` | Unauthorized                                           |
> | `400`     | `application/json` | Missing taskID or completed value                      |
> | `500`     | `application/json` | `success: false, error: updateError.message`           |
> | `200`     | `application/json` | `success: true, completed: body.completed`             |
> | `500`     | `application/json` | `success: false, error: error?.message`                |

</details>

---

<details>
 <summary><code>DELETE</code> <code><b>/tasks/delete-task?taskID={taskID}</b></code> <code>(Deletes a task on supabase)</code></summary>

##### Parameters
> | name      | type     | data type | description                  |
> |-----------|----------|-----------|------------------------------|
> | taskId    | required | string    | The ID of the task to update |

##### Responses

> | http code | content-type       | response                                                                                   |
> |-----------|--------------------|--------------------------------------------------------------------------------------------|
> | `401`     | `application/json` | Unauthorized                                                                               |
> | `400`     | `application/json` | Missing taskID                                                                             |
> | `401`     | `application/json` | `success: false, error: deleteError.message`                                               |
> | `200`     | `application/json` | `success: true`                                                                            |
> | `500`     | `application/json` | `success: false, error: error.message`                                                     |
> | `500`     | `application/json` | `success: false, error: Google Calendar delete failed (${calendarRes.status}): ${errText}` |

</details>

---

<details>
 <summary><code>POST</code> <code><b>/tasks/submit-task</b></code> <code>(Adds a task to supabase + sends to scheduler)</code></summary>

##### Parameters
> | name          | type       | data type | description              |
> |---------------|------------|----------|---------------------------|
> | name          | required   | string   | Name of task              |
> | priority      | required   | number   | Priority of Task          |
> | dueDate       | required   | string   | Due Date of Task          |
> | dueTime       | required   | string   | Due Time of Task          |
> | durationHours | required   | number   | Length of Task            |
> | isRecurring   | required   | boolean  | Does the Task recur?      |
> | frequency     | required   | number   | How often does it recur?  |
> | userId        | required   | string   | The User's ID             |

##### Responses

> | http code | content-type       | response                                    |
> |-----------|--------------------|---------------------------------------------|
> | `401`     | `application/json` | Unauthorized                                |
> | `200`     | `application/json` | `success: true, workerResult: workerResult` |
> | `500`     | `application/json` | error: `error.message`                      |

</details>

---

<details>
 <summary><code>POST</code> <code><b>/tasks/apply-task</b></code> <code>(Adds a scheduled task to google calendar + updated supabase)</code></summary>

##### Parameters
> | name          | type       | data type     | description                                 |
> |---------------|------------|---------------|---------------------------------------------|
> | body          | required   | FormattedTask | The formatted task recieved from the worker |

##### Responses

> | http code | content-type       | response                                    |
> |-----------|--------------------|---------------------------------------------|
> | `400`     | `application/json` | Missing required scheduled task fields      |
> | `500`     | `application/json` | Missing SUPABASE_URL or SUPABASE_SECRET_KEY |
> | `500`     | `application/json` | Failed to schedule task                     |
> | `200`     | `application/json` | `success: true`                             |

</details>

---

<details>
 <summary><code>POST</code> <code><b>/tasks/apply-recurring-tasks</b></code> <code>(Adds a scheduled tasks to google calendar + update supabase)</code></summary>

##### Parameters
> | name          | type       | data type       | description                                  |
> |---------------|------------|-----------------|----------------------------------------------|
> | body          | required   | FormattedTask[] | The formatted tasks recieved from the worker |

##### Responses

> | http code | content-type       | response                                    |
> |-----------|--------------------|---------------------------------------------|
> | `400`     | `application/json` | Missing required scheduled task fields      |
> | `500`     | `application/json` | Missing SUPABASE_URL or SUPABASE_SECRET_KEY |
> | `500`     | `application/json` | Failed to schedule task                     |
> | `200`     | `application/json` | `success: true`                             |

</details>