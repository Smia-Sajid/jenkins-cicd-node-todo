# Project 1 — Todo Website with Jenkins CI/CD

## Client brief

A client gave us a small Node.js todo website and asked for proper
DevOps work, not just code:

- Every push must be tested automatically — a broken change must not ship.
- The website must ship as a Docker image, the same image in every environment.
- Jenkins must build, test, build the image and deploy it on every push.
- GitHub must also check every push and pull request.
- The setup must be documented so anyone can run it and repeat the pipeline.

That is what this repo delivers. The website is the todo app. The work
is the pipeline around it.

## Architecture

```mermaid
flowchart LR
    Dev[Push to GitHub] --> GH[GitHub Actions CI\ntests + Docker build]
    Dev --> Jenkins[Jenkins\nCheckout > Install > Test\n> Build Image > Deploy]
    Jenkins --> Docker[Docker image\nnode-todo-app]
    Docker --> App[Todo website\nhttp://localhost:8000]
    App --> Health[/health]
```

## What was delivered

- **Website:** Node.js todo app, no dependencies, HTML page + JSON API
  (`/api/todos`) + `/health` — see `app.js`.
- **Tests:** 6 smoke checks in `test_app.js` — server starts, `/health`,
  home page, todos API, adding a todo, count grows. Run with `npm test`.
- **Docker:** `Dockerfile` (`node:20-alpine`, port 8000) and
  `docker-compose.yml` — run the whole site with `docker compose up --build`.
- **Jenkins:** `Jenkinsfile` — 5 stages: Checkout, Install, Test,
  Build Image, Deploy (with a `curl /health` check at the end).
- **GitHub CI:** `.github/workflows/ci.yml` — tests + Docker build on
  every push and pull request to `main`.
- **Docs:** this README — local run, Docker run, Jenkins setup on EC2,
  Jenkins job + webhook, and what was fixed from the client's notes.

## Proof checklist

- [ ] `npm test` — all checks pass (verified here, 2026-12-04)
- [ ] GitHub Actions CI green on the first push
- [ ] Jenkins pipeline green — screenshot the console
- [ ] `curl http://localhost:8000/health` returns `{"status":"ok"}`
- [ ] Todo page in the browser — screenshot it

## Live DevOps Project — Jenkins CI/CD with GitHub Integration

A small Node.js todo app, shipped with a real CI/CD pipeline: every push to
GitHub triggers Jenkins, which installs, tests, builds a Docker image and
runs the app. GitHub Actions also runs the tests and the Docker build on
every push and pull request.

Built from the project notes in
`Live DevOps Project for Resume - Jenkins CICD with GitHub Integration.pdf`
— with the mistakes in those notes fixed (see "What was fixed" below).

## What is in this repo

| File | What it is |
| --- | --- |
| `app.js` | The todo app — plain Node.js, no dependencies. HTML page + JSON API (`/api/todos`) + `/health` |
| `test_app.js` | Smoke tests — starts the app, checks `/`, `/health` and the todos API |
| `package.json` | App metadata, `npm start` / `npm test` |
| `Dockerfile` | Builds the app image (`node:20-alpine`, port 8000) |
| `docker-compose.yml` | One-command run: `docker compose up --build` |
| `LICENSE` | MIT |
| `Jenkinsfile` | The pipeline: Checkout → Install → Test → Build Image → Deploy |
| `.github/workflows/ci.yml` | GitHub Actions CI: tests + Docker build on every push/PR |
| `.dockerignore` / `.gitignore` | Keeps `node_modules` out of the image and the repo |

## How the pipeline works

```
Push to GitHub ──> Jenkins job (Pipeline script from SCM)
                    ├─ Checkout    git clone of this repo
                    ├─ Install     npm install
                    ├─ Test        npm test (5 smoke tests)
                    ├─ Build Image docker build -t node-todo-app .
                    └─ Deploy      docker run -d -p 8000:8000 node-todo-app
                                   + curl http://localhost:8000/health
```

Open http://localhost:8000 (or `http://<server-ip>:8000` on EC2) — the todo
page loads, and `/health` answers `{"status":"ok"}`.

## Run it locally (no Jenkins needed)

```bash
npm install
npm test        # 5 smoke tests, should all pass
npm start       # app on http://localhost:8000
```

Or with Docker:

```bash
docker build -t node-todo-app .
docker run -d --name node-todo-app -p 8000:8000 node-todo-app
curl http://localhost:8000/health
```

## Set up Jenkins (EC2, from the project notes)

On an Ubuntu EC2 instance:

```bash
sudo apt update
sudo apt install -y openjdk-11-jre
java -version

curl -fsSL https://pkg.jenkins.io/debian/jenkins.io.key \
  | sudo tee /usr/share/keyrings/jenkins-keyring.asc > /dev/null
echo deb [signed-by=/usr/share/keyrings/jenkins-keyring.asc] \
  https://pkg.jenkins.io/debian binary/ \
  | sudo tee /etc/apt/sources.list.d/jenkins.list > /dev/null

sudo apt-get update
sudo apt-get install -y jenkins
sudo systemctl enable jenkins
sudo systemctl start jenkins
sudo systemctl status jenkins

# First admin password:
sudo cat /var/lib/jenkins/secrets/initialAdminPassword
```

Then install Docker on the same machine (Jenkins builds and runs the image
there) and give Jenkins access to it:

```bash
sudo apt install -y docker.io
sudo usermod -a -G docker jenkins
sudo systemctl restart jenkins
```

Open `http://<server-ip>:8080`, log in, install the suggested plugins.

## Create the Jenkins job

1. New Item → name it `node-todo-app` → **Pipeline** → OK.
2. Under Pipeline, set Definition to **Pipeline script from SCM**, SCM to
   **Git**, Repository URL to `https://github.com/Smia-Sajid/jenkins-cicd-node-todo.git`.
3. Script Path stays `Jenkinsfile`. Save.
4. To build on every push: in the job, tick **GitHub hook trigger for
   GITScm polling**, and in this repo on GitHub add a webhook
   (Settings → Webhooks → Add webhook → Payload URL
   `http://<server-ip>:8080/github-webhook/` → Content type
   `application/json` → Just the push event).
5. **Build Now** — the console should end with "Pipeline is green".

## What was fixed from the notes

- `COPY..` is not valid — the Dockerfile now says `COPY . .` (and copies
  `package.json` first, so Docker caches the install layer).
- `docker build. -t node-app` is not valid — it is `docker build -t node-todo-app .`.
- The notes used `node:12.2.0-alpine` — Node 12 reached end of life in
  April 2022. The image now uses `node:20-alpine` (LTS).
- The notes had no app code at all — `app.js` and `test_app.js` are written
  here, so the pipeline builds and tests something real.
- `sudo usermod -a -G docker $USER` adds the wrong user for Jenkins — the
  Jenkins user needs the docker group (`usermod -a -G docker jenkins`),
  then restart Jenkins.
- The notes' Jenkins job was only "Execute shell" — this repo uses a
  `Jenkinsfile` (Pipeline script from SCM), so the pipeline itself is
  versioned in GitHub.

## What was verified here, and what was not

- `npm install`, `npm test` (5 smoke tests) and `npm start` with real HTTP
  checks against `/`, `/health` and `/api/todos` were run here and pass.
- `docker build` was **not** run here — there is no Docker on this machine,
  so build and run the image in Codespaces, on EC2, or on your laptop.
- Jenkins was **not** run here — the Jenkinsfile was checked by reading it
  back (stages, braces, no secrets). The real Jenkins run happens on EC2
  or in a Codespace with Docker.
- The GitHub Actions workflow (`.github/workflows/ci.yml`) was **not** run
  here — it runs on GitHub after the file is uploaded (see below).

## Uploading the workflow file

GitHub does not let apps create files under `.github/workflows/` through
the API, so `ci.yml` is uploaded by hand once, on the website:
repo → Add file → Create new file → path `.github/workflows/ci.yml` →
paste the file → Commit. After that, every push shows a green CI check.
