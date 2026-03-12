package main

import (
	"encoding/json"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins (configure for production)
	},
}

// ProgressMessage represents a progress update message
type ProgressMessage struct {
	Type    string  `json:"type"` // "progress", "result", "error"
	Step    string  `json:"step"`
	Content string  `json:"content"`
	Result  *Result `json:"result,omitempty"`
}

// WebSocketHandler handles WebSocket connections
func WebSocketHandler(c *gin.Context) {
	clientIP := c.ClientIP()
	log.Printf("[WS] Connection from %s", clientIP)

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("[WS] Upgrade error: %v", err)
		return
	}
	defer conn.Close()
	defer log.Printf("[WS] Connection closed: %s", clientIP)

	for {
		var sub Submission
		if err := conn.ReadJSON(&sub); err != nil {
			log.Printf("[WS] Read error: %v", err)
			break
		}

		if sub.Language == "" {
			sub.Language = "go"
		}

		var question *Question
		for i := range currentQuestions {
			if currentQuestions[i].ID == sub.QuestionID {
				question = &currentQuestions[i]
				break
			}
		}

		if question == nil {
			conn.WriteJSON(ProgressMessage{Type: "error", Content: "Question not found"})
			continue
		}

		var res Result
		if sub.IsTest {
			res = ExecuteCode(sub.Code, sub.UserInput, sub.Language)
		} else {
			res = SubmitCode(sub.Code, sub.Language, question.TestCases, question.Points)

			if sub.UserID > 0 {
				db.Exec("INSERT INTO submissions (user_id, question_id, language, code, passed, score) VALUES (?, ?, ?, ?, ?, ?)",
					sub.UserID, sub.QuestionID, sub.Language, sub.Code, res.Passed, res.Score)
			}
		}

		conn.WriteJSON(ProgressMessage{
			Type:   "result",
			Result: &res,
		})
	}
}

// SetupWebSocket configures WebSocket route
func SetupWebSocket(r *gin.Engine) {
	r.GET("/ws", WebSocketHandler)
}
