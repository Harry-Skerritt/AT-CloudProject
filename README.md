# AT-CloudComputing

Repository for my Advanced Technologies project using 'Cloud Computing'


## About The Project

The project is a website/webapp called 'OmniTask'

![OmniTaskLogo](https://media.harryskerritt.co.uk/assets/omni-task-logo.png)

OmniTask is a task tracker that will integrate with your calendar, and allow you to set durations for tasks in order to better utilise and plan your time.

### How It Functions
The project functions as both a website and progressive webapp (PWA).

Being a PWA the project can be 'installed' as an 'app' on mobile devices, through the use of service workers.

### Accessing The Project

The project can be accessed [here](https://omnitask.harryskerritt.co.uk) *(This is **not** the most up-to-date version)*

### Docs

API Endpoints are documented [here](https://github.com/Harry-Skerritt/AT-CloudProject/blob/master/docs/api.md)

Todo List + Ideas for future expansion are [here](https://github.com/Harry-Skerritt/AT-CloudProject/blob/master/docs/todo.md)

### Frameworks and Technologies

The front-end of the project is made with:
- The **[Astro](https://astro.build/)** framework 

The back-end of the project comprises of: 
- **[Cloudflare Workers](https://www.cloudflare.com/products/workers/)** - FaaS (For the scheduler along with a [Cloudflare Queue](https://www.cloudflare.com/products/queues/))
- **[Supabase](https://supabase.com/)** Database and Authentication

*(The project also utlises 'Resend' as an SMTP server, although that is mostly handled through Supabase)*
