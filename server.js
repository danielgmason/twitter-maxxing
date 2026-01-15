const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5555;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Paths
const STATE_DIR = path.join(__dirname, 'state');
const CONFIG_DIR = path.join(__dirname, 'config');
const ACCOUNTS_DIR = path.join(STATE_DIR, 'accounts');

// Helper: Read JSON file
async function readJSON(filePath) {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

// Helper: Write JSON file
async function writeJSON(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
}

// ============ API ROUTES ============

// GET /api/accounts - List all accounts
app.get('/api/accounts', async (req, res) => {
  try {
    const accounts = [];
    const dirs = await fs.readdir(ACCOUNTS_DIR).catch(() => []);

    for (const dir of dirs) {
      const profilePath = path.join(ACCOUNTS_DIR, dir, 'profile.json');
      const profile = await readJSON(profilePath);
      if (profile) {
        accounts.push({
          id: dir,
          ...profile
        });
      }
    }

    const activeAccount = await readJSON(path.join(STATE_DIR, 'active_account.json'));

    res.json({
      accounts,
      activeAccountId: activeAccount?.active_account_id || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/accounts/:id - Get single account
app.get('/api/accounts/:id', async (req, res) => {
  try {
    const accountDir = path.join(ACCOUNTS_DIR, req.params.id);
    const profile = await readJSON(path.join(accountDir, 'profile.json'));

    if (!profile) {
      return res.status(404).json({ error: 'Account not found' });
    }

    const discovered = await readJSON(path.join(accountDir, 'discovered_posts.json')) || { posts: [] };
    const drafts = await readJSON(path.join(accountDir, 'draft_replies.json')) || { drafts: [] };
    const learning = await readJSON(path.join(accountDir, 'learning.json')) || {};
    const followed = await readJSON(path.join(accountDir, 'followed_accounts.json')) || { followed: [] };

    res.json({
      profile,
      discovered,
      drafts,
      learning,
      followed
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/accounts - Create new account
app.post('/api/accounts', async (req, res) => {
  try {
    const { account_id, twitter_handle, vault_domain, vault_item_id, mission, persona_id } = req.body;

    if (!account_id || !twitter_handle) {
      return res.status(400).json({ error: 'account_id and twitter_handle are required' });
    }

    const accountDir = path.join(ACCOUNTS_DIR, account_id);

    // Check if account already exists
    const existing = await readJSON(path.join(accountDir, 'profile.json'));
    if (existing) {
      return res.status(409).json({ error: 'Account already exists' });
    }

    // Create profile
    const profile = {
      account_id,
      twitter_handle,
      vault_domain: vault_domain || 'x.com',
      vault_item_id: vault_item_id || null,
      mission: mission || {
        product: '',
        tagline: '',
        goal: '',
        target_audience: [],
        value_props: [],
        engagement_triggers: []
      },
      seed_accounts: [],
      avoid_topics: [],
      persona_id: persona_id || 'technical_practitioner',
      created_at: new Date().toISOString()
    };

    // Create all state files
    await writeJSON(path.join(accountDir, 'profile.json'), profile);
    await writeJSON(path.join(accountDir, 'learning.json'), {
      successful_engagements: [],
      discovered_patterns: [],
      effective_accounts: [],
      ineffective_approaches: [],
      last_updated: null
    });
    await writeJSON(path.join(accountDir, 'discovered_posts.json'), { posts: [], last_discovery: null });
    await writeJSON(path.join(accountDir, 'draft_replies.json'), { drafts: [], last_generated: null });
    await writeJSON(path.join(accountDir, 'followed_accounts.json'), { followed: [], pending_follow: [], last_updated: null });
    await writeJSON(path.join(accountDir, 'session_log.json'), { sessions: [], current_session: null });

    res.status(201).json({ success: true, account: profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/accounts/:id - Update account
app.put('/api/accounts/:id', async (req, res) => {
  try {
    const accountDir = path.join(ACCOUNTS_DIR, req.params.id);
    const profilePath = path.join(accountDir, 'profile.json');

    const existing = await readJSON(profilePath);
    if (!existing) {
      return res.status(404).json({ error: 'Account not found' });
    }

    const updated = {
      ...existing,
      ...req.body,
      account_id: req.params.id, // Prevent changing ID
      updated_at: new Date().toISOString()
    };

    await writeJSON(profilePath, updated);
    res.json({ success: true, account: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/accounts/:id - Delete account
app.delete('/api/accounts/:id', async (req, res) => {
  try {
    const accountDir = path.join(ACCOUNTS_DIR, req.params.id);
    await fs.rm(accountDir, { recursive: true, force: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/accounts/:id/activate - Set as active account
app.post('/api/accounts/:id/activate', async (req, res) => {
  try {
    const accountDir = path.join(ACCOUNTS_DIR, req.params.id);
    const profile = await readJSON(path.join(accountDir, 'profile.json'));

    if (!profile) {
      return res.status(404).json({ error: 'Account not found' });
    }

    await writeJSON(path.join(STATE_DIR, 'active_account.json'), {
      active_account_id: req.params.id,
      last_updated: new Date().toISOString()
    });

    res.json({ success: true, activeAccountId: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/personas - Get all personas
app.get('/api/personas', async (req, res) => {
  try {
    const personas = await readJSON(path.join(CONFIG_DIR, 'personas.json'));
    res.json(personas || { personas: {} });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/config/pacing - Get pacing config
app.get('/api/config/pacing', async (req, res) => {
  try {
    const pacing = await readJSON(path.join(CONFIG_DIR, 'pacing.json'));
    res.json(pacing || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/accounts/:id/drafts/:draftId/approve - Approve a draft
app.post('/api/accounts/:id/drafts/:draftId/approve', async (req, res) => {
  try {
    const draftsPath = path.join(ACCOUNTS_DIR, req.params.id, 'draft_replies.json');
    const drafts = await readJSON(draftsPath);

    if (!drafts) {
      return res.status(404).json({ error: 'Drafts not found' });
    }

    const draft = drafts.drafts.find(d => d.id === req.params.draftId);
    if (!draft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    draft.status = 'approved';
    draft.approved_at = new Date().toISOString();
    if (req.body.edited_content) {
      draft.edited_reply = req.body.edited_content;
    }

    await writeJSON(draftsPath, drafts);
    res.json({ success: true, draft });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/accounts/:id/drafts/:draftId/reject - Reject a draft
app.post('/api/accounts/:id/drafts/:draftId/reject', async (req, res) => {
  try {
    const draftsPath = path.join(ACCOUNTS_DIR, req.params.id, 'draft_replies.json');
    const drafts = await readJSON(draftsPath);

    if (!drafts) {
      return res.status(404).json({ error: 'Drafts not found' });
    }

    const draft = drafts.drafts.find(d => d.id === req.params.draftId);
    if (!draft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    draft.status = 'rejected';
    draft.rejected_at = new Date().toISOString();
    draft.rejection_reason = req.body.reason || '';

    await writeJSON(draftsPath, drafts);
    res.json({ success: true, draft });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/accounts/:id/posts/:postId/feedback - Add feedback to a post
app.post('/api/accounts/:id/posts/:postId/feedback', async (req, res) => {
  try {
    const postsPath = path.join(ACCOUNTS_DIR, req.params.id, 'discovered_posts.json');
    const posts = await readJSON(postsPath);

    if (!posts) {
      return res.status(404).json({ error: 'Posts not found' });
    }

    const post = posts.posts.find(p => p.id === req.params.postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    post.feedback = req.body.feedback;
    post.feedback_at = new Date().toISOString();

    await writeJSON(postsPath, posts);
    res.json({ success: true, post });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Catch-all: serve index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║         Twitter Maxxing Dashboard              ║
║────────────────────────────────────────────────║
║  Server running at: http://localhost:${PORT}       ║
║                                                ║
║  Open this URL in your browser to get started  ║
╚════════════════════════════════════════════════╝
  `);
});
