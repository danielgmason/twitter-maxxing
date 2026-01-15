# Twitter Maxxing

AI-powered Twitter engagement system with human oversight. Discovers relevant content, drafts authentic replies, and posts only with your approval.

## Features

- **Multi-account support**: Manage multiple Twitter accounts with different missions
- **Configurable personas**: Technical Expert, Helpful Practitioner, Thought Leader, etc.
- **Intelligent discovery**: Claude Code finds relevant content using goal-driven reasoning
- **Human checkpoints**: Review and approve all posts before they go live
- **Learning system**: Tracks what works and improves over time
- **VaultRunner integration**: Secure authentication via 1Password

## Quick Start

### Prerequisites

- Node.js 18+
- Claude Code CLI
- VaultRunner extension (for authentication)

### Installation

```bash
# Clone the repo
git clone <your-repo-url>
cd twitter-maxxing

# Install dependencies
npm install

# Start the dashboard
npm start
```

Open http://localhost:3000 in your browser.

### Setup

1. **Add an account**: Click "Add Account" and enter your Twitter handle
2. **Configure goals**: Set your product, target audience, and engagement triggers
3. **Choose persona**: Select the engagement style that fits your brand
4. **Run discovery**: Use Claude Code to find relevant content

## Usage

### Running Discovery

The dashboard is for configuration and review. The actual discovery runs via Claude Code:

```bash
# Start Claude Code in this project directory
claude

# Then tell it to run discovery
> Run a discovery cycle for the active account
```

Claude Code will:
1. Log into Twitter using VaultRunner
2. Search for relevant content based on your goals
3. Draft replies using your chosen persona
4. Save everything to state files
5. You review and approve in the dashboard

### Reviewing & Approving

1. Open the dashboard (http://localhost:3000)
2. Go to "Discovery" tab
3. Review each discovered post and draft reply
4. Click "Approve" to queue for posting, or "Reject" to skip

### Posting Approved Content

```bash
# In Claude Code
> Post the approved drafts for the active account
```

## Project Structure

```
twitter-maxxing/
├── server.js              # Express server for dashboard API
├── public/
│   └── index.html         # Dashboard UI
├── config/
│   ├── personas.json      # Engagement persona definitions
│   └── pacing.json        # Timing configuration
├── state/
│   ├── active_account.json
│   └── accounts/
│       └── {account_id}/
│           ├── profile.json         # Account config & mission
│           ├── learning.json        # What works, patterns
│           ├── discovered_posts.json
│           ├── draft_replies.json
│           └── session_log.json
├── CLAUDE.md              # Instructions for Claude Code
├── package.json
└── README.md
```

## Configuration

### Account Profile

Each account has a profile with:
- **mission.product**: What you're promoting
- **mission.goal**: Your engagement objective
- **mission.target_audience**: Who you want to reach
- **mission.engagement_triggers**: What situations to engage with
- **avoid_topics**: What to stay away from
- **persona_id**: Which engagement style to use

### Personas

Built-in personas:
- **technical_expert**: Deep technical insights, code examples
- **helpful_practitioner**: Friendly, practical tips
- **technical_practitioner**: Hybrid of both (recommended)
- **thought_leader**: Big-picture takes, industry commentary
- **community_builder**: Supportive, celebrates others

## Safety & Checkpoints

**All public actions require approval:**
- Posting replies
- Following accounts
- Liking/retweeting
- Direct messages

**No approval needed:**
- Searching
- Scrolling/browsing
- Drafting replies
- Reading profiles

## Long-Running Mode

### Using the Runner Script

The included runner script provides an easy way to run discovery cycles:

```bash
# Make script executable (first time only)
chmod +x scripts/runner.sh

# Run a single discovery cycle
./scripts/runner.sh discover

# Run continuous discovery (5 iterations)
./scripts/runner.sh loop 5

# Post approved drafts
./scripts/runner.sh post

# Start server only
./scripts/runner.sh server
```

### Using Ralph-Wiggum Plugin

For extended sessions with more control:

```bash
# Install the plugin
/plugin install ralph-wiggum@claude-plugins-official

# Run in loop mode
/ralph-loop "Run discovery cycles for the active account, generating drafts for any relevant posts found" --max-iterations 10
```

## Setup on a New Computer

1. Clone or copy this folder to your new machine
2. Ensure you have:
   - Node.js 18+
   - Claude Code CLI installed
   - VaultRunner browser extension (for authentication)
   - Your Twitter accounts saved in 1Password

3. Install and run:
```bash
cd twitter-maxxing
npm install
npm start
```

4. Open http://localhost:5555 and add your accounts

## API Reference

The dashboard server exposes these endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/accounts` | List all accounts |
| GET | `/api/accounts/:id` | Get account details |
| POST | `/api/accounts` | Create new account |
| PUT | `/api/accounts/:id` | Update account |
| DELETE | `/api/accounts/:id` | Delete account |
| POST | `/api/accounts/:id/activate` | Set as active |
| GET | `/api/personas` | Get persona configs |
| GET | `/api/config/pacing` | Get pacing settings |
| POST | `/api/accounts/:id/drafts/:draftId/approve` | Approve draft |
| POST | `/api/accounts/:id/drafts/:draftId/reject` | Reject draft |

## License

MIT
