const jsonServer = require('json-server');
const server = jsonServer.create();
const router = jsonServer.router('db.json');
const middlewares = jsonServer.defaults();
const fs = require('fs');
const path = require('path');

// Helper function to read and write db.json
const getDbData = () => {
  const dbPath = path.join(__dirname, 'db.json');
  const data = fs.readFileSync(dbPath, 'utf8');
  return JSON.parse(data);
};

const writeDbData = (data) => {
  const dbPath = path.join(__dirname, 'db.json');
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

// Helper function to get max ID from array
const getMaxId = (array) => {
  if (!array || array.length === 0) return 0;
  return Math.max(...array.map(item => parseInt(item.id) || 0));
};

server.use(middlewares);
server.use(jsonServer.bodyParser);

// Override POST for posts - auto increment ID
server.post('/posts', (req, res, next) => {
  const data = getDbData();
  const posts = data.posts || [];
  const maxId = getMaxId(posts);

  // If ID is not provided, auto-increment
  if (!req.body.id) {
    req.body.id = String(maxId + 1);
  }

  // Initialize isDeleted if not provided
  if (req.body.isDeleted === undefined) {
    req.body.isDeleted = false;
  }

  next();
});

// Override POST for comments - auto increment ID
server.post('/comments', (req, res, next) => {
  const data = getDbData();
  const comments = data.comments || [];
  const maxId = getMaxId(comments);

  // If ID is not provided, auto-increment
  if (!req.body.id) {
    req.body.id = String(maxId + 1);
  }

  // Initialize isDeleted if not provided
  if (req.body.isDeleted === undefined) {
    req.body.isDeleted = false;
  }

  next();
});

// Custom DELETE for posts - soft delete
server.delete('/posts/:id', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const postIndex = data.posts.findIndex(p => p.id === id);

  if (postIndex !== -1) {
    // Soft delete by setting isDeleted to true
    data.posts[postIndex].isDeleted = true;
    writeDbData(data);
    res.json({ ...data.posts[postIndex] });
  } else {
    res.status(404).json({ error: 'Post not found' });
  }
});

// Custom DELETE for comments - soft delete
server.delete('/comments/:id', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const commentIndex = data.comments.findIndex(c => c.id === id);

  if (commentIndex !== -1) {
    // Soft delete by setting isDeleted to true
    data.comments[commentIndex].isDeleted = true;
    writeDbData(data);
    res.json({ ...data.comments[commentIndex] });
  } else {
    res.status(404).json({ error: 'Comment not found' });
  }
});

// Custom GET for posts - exclude soft deleted posts by default
// Include soft deleted posts if query param includeDeleted=true
server.get('/posts', (req, res, next) => {
  const includeDeleted = req.query.includeDeleted === 'true';

  if (includeDeleted) {
    // Return all posts including deleted ones
    next();
  } else {
    // Return only non-deleted posts
    const data = getDbData();
    const posts = (data.posts || []).filter(p => !p.isDeleted);
    res.json(posts);
  }
});

// Custom GET for comments - exclude soft deleted comments by default
server.get('/comments', (req, res, next) => {
  const includeDeleted = req.query.includeDeleted === 'true';

  if (includeDeleted) {
    next();
  } else {
    const data = getDbData();
    const comments = (data.comments || []).filter(c => !c.isDeleted);
    res.json(comments);
  }
});

// Custom GET single post - check if deleted
server.get('/posts/:id', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const post = data.posts.find(p => p.id === id);

  if (post) {
    if (post.isDeleted) {
      res.status(410).json({ error: 'Post has been deleted', post });
    } else {
      res.json(post);
    }
  } else {
    res.status(404).json({ error: 'Post not found' });
  }
});

// Custom GET single comment - check if deleted
server.get('/comments/:id', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const comment = data.comments.find(c => c.id === id);

  if (comment) {
    if (comment.isDeleted) {
      res.status(410).json({ error: 'Comment has been deleted', comment });
    } else {
      res.json(comment);
    }
  } else {
    res.status(404).json({ error: 'Comment not found' });
  }
});

// Custom PUT for posts - preserve isDeleted status
server.put('/posts/:id', (req, res, next) => {
  const id = req.params.id;
  const data = getDbData();
  const existingPost = data.posts.find(p => p.id === id);

  if (existingPost) {
    // Preserve isDeleted status
    if (existingPost.isDeleted && req.body.isDeleted === undefined) {
      req.body.isDeleted = true;
    }
    if (req.body.isDeleted === undefined) {
      req.body.isDeleted = false;
    }
  }

  next();
});

// Custom PUT for comments - preserve isDeleted status
server.put('/comments/:id', (req, res, next) => {
  const id = req.params.id;
  const data = getDbData();
  const existingComment = data.comments.find(c => c.id === id);

  if (existingComment) {
    // Preserve isDeleted status
    if (existingComment.isDeleted && req.body.isDeleted === undefined) {
      req.body.isDeleted = true;
    }
    if (req.body.isDeleted === undefined) {
      req.body.isDeleted = false;
    }
  }

  next();
});

// Restore a soft deleted post
server.post('/posts/:id/restore', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const postIndex = data.posts.findIndex(p => p.id === id);

  if (postIndex !== -1) {
    data.posts[postIndex].isDeleted = false;
    writeDbData(data);
    res.json({ ...data.posts[postIndex] });
  } else {
    res.status(404).json({ error: 'Post not found' });
  }
});

// Restore a soft deleted comment
server.post('/comments/:id/restore', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const commentIndex = data.comments.findIndex(c => c.id === id);

  if (commentIndex !== -1) {
    data.comments[commentIndex].isDeleted = false;
    writeDbData(data);
    res.json({ ...data.comments[commentIndex] });
  } else {
    res.status(404).json({ error: 'Comment not found' });
  }
});

// Permanently delete a post (hard delete)
server.delete('/posts/:id/permanent', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const postIndex = data.posts.findIndex(p => p.id === id);

  if (postIndex !== -1) {
    const deletedPost = data.posts.splice(postIndex, 1)[0];
    writeDbData(data);
    res.json({ message: 'Post permanently deleted', post: deletedPost });
  } else {
    res.status(404).json({ error: 'Post not found' });
  }
});

// Permanently delete a comment (hard delete)
server.delete('/comments/:id/permanent', (req, res) => {
  const id = req.params.id;
  const data = getDbData();
  const commentIndex = data.comments.findIndex(c => c.id === id);

  if (commentIndex !== -1) {
    const deletedComment = data.comments.splice(commentIndex, 1)[0];
    writeDbData(data);
    res.json({ message: 'Comment permanently deleted', comment: deletedComment });
  } else {
    res.status(404).json({ error: 'Comment not found' });
  }
});

server.use(router);
server.listen(3000, () => {
  console.log('JSON Server is running on port 3000');
});
