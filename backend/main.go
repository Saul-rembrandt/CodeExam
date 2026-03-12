package main

import (
"fmt"
"log"
"os"

"github.com/gin-gonic/gin"
)

func main() {
// Initialize database
if err := InitDatabase(); err != nil {
log.Fatalf("Failed to initialize database: %v", err)
}
defer CloseDatabase()

// Load questions
LoadQuestions()

// Setup Gin router
r := gin.Default()

// CORS middleware
r.Use(func(c *gin.Context) {
c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
if c.Request.Method == "OPTIONS" {
c.AbortWithStatus(204)
return
}
c.Next()
})

// Setup routes
SetupRoutes(r)
SetupWebSocket(r)

// Get port
port := os.Getenv("BACKEND_PORT")
if port == "" {
port = "8081"
}

fmt.Printf("Backend server starting on :%s...\n", port)
r.Run(":" + port)
}
