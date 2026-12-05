> Work in progress: phase 1 of 4.

# gitops-platform

A GitOps platform that runs one app on kind, with the cloud runs coming later.

## In 60 seconds

Coming in phase 1 (diagram) and phase 4 (final skill table).

## Why I built it

Most of my DevOps work is for clients. I run Kubernetes on AKS with Flux, write the infra in OpenTofu, keep secrets in SOPS, deploy apps to Azure Container Apps and move apps from VMs into containers. All of that lives in private client repos, so I can't show any of it. My GitHub shows my backend work (NestJS, bots) and nothing from the infra side, and on my CV the infra side was only a list of tool names. A list doesn't tell you whether I can use them.

So I built this repo to show the work. It's one small app, and I'm building the whole platform around it: the container image, CI, GitOps with Flux, and the cloud infra in OpenTofu. The goal is that anyone can read every file and run the whole thing on a laptop with one command. I generated the app with [NestOps](https://github.com/Fighteros/NestOps), a NestJS generator I wrote, and then fixed what it was missing for Kubernetes (see the [journal](docs/journal.md)).

## How it works

Coming in phase 1.

## Run it yourself

Coming in phase 1.

## Cloud runs

Coming in phase 2 (AWS) and phase 3 (Azure).

## Design decisions

See [docs/adr](docs/adr/README.md). The first ADRs come in phase 1.

## Problems I ran into

Taken from [docs/journal.md](docs/journal.md) in phase 4.

## What I learned

Coming in phase 4.

## Limits and what I would do next

Coming in phase 4.

## Security notes

Coming in phase 1.
