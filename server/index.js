import express from 'express';
import { app } from './app.js';
app.use(express.static('client/dist'));
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`WorkSphere on http://localhost:${port}`));
