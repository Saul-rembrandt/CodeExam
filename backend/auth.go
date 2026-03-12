package main

import (
	"crypto/md5"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// User represents a user account
type User struct {
	ID        int       `json:"id"`
	Username  string    `json:"username"`
	Email     string    `json:"email"`
	Password  string    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
}

// AuthRequest represents authentication request payload
type AuthRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
	Email    string `json:"email"`
	IsSignup bool   `json:"is_signup"`
}

// AuthResponse represents authentication response
type AuthResponse struct {
	Token    string `json:"token"`
	UserID   int    `json:"user_id"`
	Username string `json:"username"`
	Email    string `json:"email"`
	Message  string `json:"message"`
}

// hashPassword creates MD5 hash of password (use bcrypt in production)
func hashPassword(password string) string {
	return fmt.Sprintf("%x", md5.Sum([]byte(password)))
}

// generateToken generates a simple token (use JWT in production)
func generateToken(userID int, username string) string {
	return fmt.Sprintf("token_%d_%s_%d", userID, username, time.Now().Unix())
}

// RegisterHandler handles user registration
func RegisterHandler(c *gin.Context) {
	var req AuthRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	hash := hashPassword(req.Password)
	result, err := db.Exec("INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
		req.Username, req.Email, hash)

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Username or email already exists"})
		return
	}

	userID, _ := result.LastInsertId()
	token := generateToken(int(userID), req.Username)

	db.Exec("INSERT INTO tokens (user_id, token, expires_at) VALUES (?, ?, ?)",
		userID, token, time.Now().AddDate(0, 1, 0))

	c.JSON(http.StatusOK, AuthResponse{
		Token:    token,
		UserID:   int(userID),
		Username: req.Username,
		Email:    req.Email,
		Message:  "Registered successfully",
	})
}

// LoginHandler handles user login
func LoginHandler(c *gin.Context) {
	var req AuthRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	hash := hashPassword(req.Password)
	var user User

	err := db.QueryRow("SELECT id, username, email FROM users WHERE username = ? AND password = ?",
		req.Username, hash).Scan(&user.ID, &user.Username, &user.Email)

	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	token := generateToken(user.ID, user.Username)
	db.Exec("INSERT INTO tokens (user_id, token, expires_at) VALUES (?, ?, ?)",
		user.ID, token, time.Now().AddDate(0, 1, 0))

	c.JSON(http.StatusOK, AuthResponse{
		Token:    token,
		UserID:   user.ID,
		Username: user.Username,
		Email:    user.Email,
		Message:  "Logged in successfully",
	})
}

// LanguagesHandler returns list of supported languages
func LanguagesHandler(c *gin.Context) {
	langs := []map[string]string{}
	for key, lang := range SupportedLanguages {
		langs = append(langs, map[string]string{
			"id":       key,
			"name":     lang.Name,
			"template": lang.Template,
		})
	}
	c.JSON(http.StatusOK, langs)
}
