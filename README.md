# NDTC Campaign Tracker

A tiny application for organizing campaigns and tracking event metrics. This app is currently minimal in functionality. For this technical assessment, we would like you to complete some tasks and also implement a larger feature. See the bottom of the page for further instructions. Ideally, we'd like you to spend 3 hours or less on this assignment. It's all right if you don't get to everything—this is a chance for us to see how you tackle problems!

## Quick Start

1. **Install all dependencies**
```bash
npm install
```

2. **Start both frontend and backend:**
```bash
npm run dev
```

3. **Access the application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Health Check: http://localhost:3001/health

## Project Structure

```
ndtc-campaign-tracker/
├── backend/          # Express.js API server
├── frontend/         # Next.js frontend application (App Router)
├── package.json      # Root package with workspace scripts
└── README.md         # This file
```

## Architecture

- **Backend**: Node.js/Express REST API with TypeScript
- **Frontend**: Next.js (App Router) with TypeScript
- **Database**: SQLite (in-memory for development)
- **Communication**: RESTful API with JSON

## Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build both applications for production
- `npm run dev:backend` - Start only backend
- `npm run dev:frontend` - Start only frontend

## API Endpoints

### Candidates
- `GET /api/candidates` - List all candidates
- `POST /api/candidates` - Create new candidate
- `GET /api/candidates/:id` - Get candidate details
- `PUT /api/candidates/:id` - Update candidate

### Events
- `GET /api/events` - List all events
- `POST /api/events` - Create new event

## Current Implementation Status
✅ **TODOs (Required)**
- If an attendee donates to an event, let's add that to the Event's `Total Monies Raised`
    - Account for the case where an `Attendance` record is deleted
- Our API could use better error handling; implement some changes and note them in this README
- Implement pagination for our API and ensure all our endpoints support full CRUD operations
- Add at least one of the following:
    - Add rate limiting and request logging middleware
    - Add integration/unit tests
    - Add support for a more persistent database

💡 **Additional Features (Pick one!)**
Currently, our application has limited functionality but would benefit from additional features to enhance the user experience! For this exercise, please pick one feature to implement. It should be one that you think would greatly enhance user experience or reduce security gaps, etc. You can select one from the list below or think of one yourself! We would also love to see a design diagram, but that is completely optional. You can use a tool like [Whimsical](https://whimsical.com/) or [Figma](https://www.figma.com/).
- Data recovery for accidentally deleted data
- Add authentication and role-based access control (admin/user separation):
  - Right now, anyone can stumble upon the `/admin` dashboard. Add some basic authentication so we can control access to that page and also be able to "upgrade" a user to an admin
- A way to bulk import candidates, events, volunteers, and attendances (e.g., CSV, JSON):
  - We should also be able to create an export PDF or print-out
- Create your own feature!

## Production Deployment Plan

The way I prefer to handle production deployments is usually through github actions.
Through those, I can set the deployment (to vercel, AWS, or gcloud) to be dependent on
a successful test run, adding a level of regression-testing to any change that is merged.

## About my process

First, I chose to focus on implementing integration tests for at least the two main
resources, Candidates and Events, which can be run with `npm run test`. I figured this 
was a good place to start because I could then use those integ tests to verify all of 
the other changes I made, and they also were helpful in identifying places where error 
handling was necessary.

Once I had tests covering the existing operations on those resources, I added tests to
cover the missing CRUD operations such as deletions and updates, and then added those
operations to the resources. Having the tests in place first allowed me to immediately
verify that the operations worked as expected without needing to rely on front-end
validation during development.

Since I was already implementing deletion for these resources, I then chose the Deletion
Recovery for my additional feature. I chose to do this by treating the Candidate and Event
tables as persistent records, and rather than removing them from the tables, adding a
deletedAt flag and updating all GET calls to ignore entries with that flag set. This would
allow us to easily access a record of deleted entries, as well as allowing for undoing
unintended deletions. (This approach did have some drawbacks, which I address in the 
Time Constrainst section.)

For the API to handle undoing deletions, I created a /deletions resource under both resources.
Calling GET on those resources returns all Candidates/Events that have been deleted, and
calling DELETE on /[id]/deletions undoes the deletion. The frontend could use these new
endpoints to display a page of deleted values, and then provide a button for each field
in the UI to "restore" the data.

From there, I moved on to implementing the total money raised feature. To avoid race-conditions
when multiple attendences are created in quick succession, as well as to avoid long
delays during Read requests, I decided to re-calculate the moneyRaised column from scratch
each time an attendance is created or deleted, rather than doing the calculation at read-time.

## Time Constraints

Due to time constraints, there were a few changes that I was not able to get to:
- I unfortunately did not have time to implement pagination. If I had had the time, I would have done this by taking advantage of the fact that the getAll() methods are already always sorted, using LIMIT and OFFSET to paginate the data.
- One drawback of the solution I used for undoing deletions is that marking the deletedAt flag for a row would not be prevented due to foreign keys existing in the same way that deleting the rows entirely would, unless we manually add those restrictions. If I had more time, I would have added such restrictions in order ensure that the DELETE calls behave more like full deletions, with the same restrictions based on foreign keys.
- I only focused on the Events and Candidates resources for the purposes of integration tests and adding full CRUD operations. Given more time, I would have wanted to do the same for the other resources, especially Attendances, since that table is so heavily tied to the Events table.


