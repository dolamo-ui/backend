import { Router, Request, Response } from "express";
import { pool } from "../db";

const router = Router();

// GET all bookmarks
router.get("/", async (_req, res) => {
  try {
    const result = await pool.query("SELECT * FROM bookmarks ORDER BY timestamp DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching bookmarks" });
  }
});

// SEARCH bookmarks
router.get("/search", async (req, res) => {
  const query = (req.query.q as string) || "";
  try {
    const result = await pool.query(
      `SELECT * FROM bookmarks
       WHERE LOWER(title) LIKE LOWER($1)
          OR LOWER(description) LIKE LOWER($1)
          OR LOWER(tag) LIKE LOWER($1)
       ORDER BY timestamp DESC`,
      [`%${query}%`]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: "Search failed" });
  }
});

// CREATE new bookmark
router.post("/", async (req, res) => {
  const { folder, title, link, description, tag } = req.body;

  if (!folder || !title || !link || !description || !tag) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO bookmarks (folder, title, link, description, tag)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [folder, title, link, description, tag]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error saving bookmark" });
  }
});

// UPDATE bookmark
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { folder, title, link, description, tag } = req.body;

  try {
    const result = await pool.query(
      `UPDATE bookmarks
       SET folder=$1, title=$2, link=$3, description=$4, tag=$5, timestamp=NOW()
       WHERE id=$6
       RETURNING *`,
      [folder, title, link, description, tag, id]
    );

    if (result.rowCount === 0) return res.status(404).json({ message: "Bookmark not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Error updating bookmark" });
  }
});

// DELETE bookmark
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query("DELETE FROM bookmarks WHERE id=$1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ message: "Bookmark not found" });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ message: "Error deleting bookmark" });
  }
});

export default router;
