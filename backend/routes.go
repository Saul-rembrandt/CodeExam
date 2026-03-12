package main

import (
	"encoding/json"
	"fmt"
	"io/ioutil"
	"log"
	"math/rand"
	"net/http"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
)

// Question represents a coding question
type Question struct {
	ID           string     `json:"id"`
	Title        string     `json:"title"`
	Description  string     `json:"description"`
	InputFormat  string     `json:"input_format"`
	OutputFormat string     `json:"output_format"`
	Constraints  string     `json:"constraints"`
	TimeLimit    string     `json:"time_limit"`
	MemoryLimit  string     `json:"memory_limit"`
	Template     string     `json:"template"`
	Points       int        `json:"points"`
	TestCases    []TestCase `json:"test_cases"`
}

// Config represents configuration
type Config struct {
	SelectedIDs []string `json:"selected_ids"`
	RandomMode  bool     `json:"random_mode"`
}

// Submission represents a code submission
type Submission struct {
	QuestionID string `json:"question_id"`
	Code       string `json:"code"`
	IsTest     bool   `json:"is_test"`
	UserInput  string `json:"user_input"`
	Language   string `json:"language"`
	UserID     int    `json:"user_id"`
}

var allQuestions []Question
var currentQuestions []Question

// LoadQuestions loads questions from JSON files
func LoadQuestions() {
	files := []string{"easy.json", "medium.json", "hard.json", "expert.json"}
	allQuestions = []Question{}

	for _, f := range files {
		path := filepath.Join("questions", f)
		data, err := ioutil.ReadFile(path)
		if err != nil {
			log.Printf("Error reading %s: %v", path, err)
			continue
		}
		var qs []Question
		if err := json.Unmarshal(data, &qs); err != nil {
			log.Printf("Error unmarshaling %s: %v", path, err)
			continue
		}
		allQuestions = append(allQuestions, qs...)
	}

	configPath := filepath.Join("questions", "config.json")
	configData, err := ioutil.ReadFile(configPath)
	var config Config
	if err == nil {
		json.Unmarshal(configData, &config)
	}

	if config.RandomMode {
		rand.Seed(time.Now().UnixNano())
		currentQuestions = make([]Question, len(allQuestions))
		copy(currentQuestions, allQuestions)
		rand.Shuffle(len(currentQuestions), func(i, j int) {
			currentQuestions[i], currentQuestions[j] = currentQuestions[j], currentQuestions[i]
		})
	} else if len(config.SelectedIDs) > 0 {
		currentQuestions = []Question{}
		for _, id := range config.SelectedIDs {
			for _, q := range allQuestions {
				if q.ID == id {
					currentQuestions = append(currentQuestions, q)
					break
				}
			}
		}
	} else {
		currentQuestions = allQuestions
	}
}

// QuestionsHandler returns all questions (without hidden test cases)
func QuestionsHandler(c *gin.Context) {
	type PublicQuestion struct {
		ID           string     `json:"id"`
		Title        string     `json:"title"`
		Description  string     `json:"description"`
		InputFormat  string     `json:"input_format"`
		OutputFormat string     `json:"output_format"`
		Constraints  string     `json:"constraints"`
		TimeLimit    string     `json:"time_limit"`
		MemoryLimit  string     `json:"memory_limit"`
		Template     string     `json:"template"`
		Points       int        `json:"points"`
		TestCases    []TestCase `json:"test_cases"`
	}

	renderQs := make([]PublicQuestion, len(currentQuestions))
	for i, q := range currentQuestions {
		publicCases := []TestCase{}
		for _, tc := range q.TestCases {
			if !tc.IsHidden {
				publicCases = append(publicCases, tc)
			}
		}
		renderQs[i] = PublicQuestion{
			ID:           q.ID,
			Title:        q.Title,
			Description:  q.Description,
			InputFormat:  q.InputFormat,
			OutputFormat: q.OutputFormat,
			Constraints:  q.Constraints,
			TimeLimit:    q.TimeLimit,
			MemoryLimit:  q.MemoryLimit,
			Template:     q.Template,
			Points:       q.Points,
			TestCases:    publicCases,
		}
	}
	c.JSON(http.StatusOK, renderQs)
}

// SubmitHandler handles code submission
func SubmitHandler(c *gin.Context) {
	var sub Submission
	if err := c.ShouldBindJSON(&sub); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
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
		c.JSON(http.StatusNotFound, gin.H{"error": "Question not found"})
		return
	}

	var res Result
	if sub.IsTest {
		res = ExecuteCode(sub.Code, sub.UserInput, sub.Language)
	} else {
		res = SubmitCode(sub.Code, sub.Language, question.TestCases, question.Points)

		// Save submission to database
		if sub.UserID > 0 {
			db.Exec("INSERT INTO submissions (user_id, question_id, language, code, passed, score) VALUES (?, ?, ?, ?, ?, ?)",
				sub.UserID, sub.QuestionID, sub.Language, sub.Code, res.Passed, res.Score)
		}
	}

	c.JSON(http.StatusOK, res)
}

// SetupRoutes configures all API routes
func SetupRoutes(r *gin.Engine) {
	// Auth routes
	r.POST("/api/auth/register", RegisterHandler)
	r.POST("/api/auth/login", LoginHandler)

	// Question routes
	r.GET("/api/questions", QuestionsHandler)
	r.GET("/api/languages", LanguagesHandler)

	// Submission routes
	r.POST("/api/submit", SubmitHandler)
}
