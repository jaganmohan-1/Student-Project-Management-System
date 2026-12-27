const express = require("express");

const app = express();

const PORT = 3000;

app.get("/", function(req, res) {
    res.send("Student Project Manager Backend is Working!");
});

app.get("/api/projects", function(req, res) {
    res.json([
        {
            name: "AI Student Assistant",
            leader: "Jagan",
            technology: "JavaScript"
        }
    ]);
});

app.get("/api/student", function(req, res) {
    res.json({
        name: "Jagan",
        course: "ECE",
        year: "Final Year"
    });
});

app.listen(PORT, function() {
    console.log(`Server running on http://localhost:${PORT}`);
});