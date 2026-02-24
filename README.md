# Modern Pipes

A modern, self-hosted recreation of Yahoo! Pipes using React Flow and Node.js.

## Prerequisites

- Docker
- Docker Compose

## Getting Started

1.  Navigate to the project directory:
    ```bash
    cd modern-pipes
    ```

2.  Start the services:
    ```bash
    docker-compose up --build
    ```

3.  Open your browser to:
    [http://localhost:8080](http://localhost:8080)

## Features

-   **Visual Editor:** Drag and drop nodes to create your pipe.
-   **RSS Input:** Fetch data from any RSS feed.
-   **Filter:** Filter items by keyword.
-   **Output:** View the results as JSON.
-   **Self-Hosted:** Runs entirely in Docker.

## Architecture

-   **Client:** React + TypeScript + React Flow (Served via Nginx)
-   **Server:** Node.js + Express (Executes the pipes)
