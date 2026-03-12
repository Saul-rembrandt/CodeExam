package main

// Language represents a supported programming language
type Language struct {
	Name       string
	Extension  string
	Compiler   string
	CompileCmd string
	RunCmd     string
	Template   string
}

// SupportedLanguages defines all supported languages
var SupportedLanguages = map[string]Language{
	"go": {
		Name:      "Go",
		Extension: ".go",
		Compiler:  "go",
		CompileCmd: "go build -o {{output}} {{input}}",
		RunCmd:    "{{output}}",
		Template: `package main

import "fmt"

func main() {
	var n int
	fmt.Scan(&n)
	fmt.Println(n)
}`,
	},
	"python": {
		Name:       "Python",
		Extension:  ".py",
		Compiler:   "python3",
		CompileCmd: "",
		RunCmd:     "python3 {{input}}",
		Template: `n = int(input())
print(n)
`,
	},
	"cpp": {
		Name:       "C++",
		Extension:  ".cpp",
		Compiler:   "g++",
		CompileCmd: "g++ -o {{output}} {{input}}",
		RunCmd:     "{{output}}",
		Template: `#include <iostream>
using namespace std;

int main() {
	int n;
	cin >> n;
	cout << n << endl;
	return 0;
}`,
	},
	"java": {
		Name:       "Java",
		Extension:  ".java",
		Compiler:   "javac",
		CompileCmd: "javac {{input}}",
		RunCmd:     "java -cp {{workdir}} Main",
		Template: `import java.util.Scanner;

public class Main {
	public static void main(String[] args) {
		Scanner sc = new Scanner(System.in);
		int n = sc.nextInt();
		System.out.println(n);
	}
}`,
	},
	"javascript": {
		Name:       "JavaScript",
		Extension:  ".js",
		Compiler:   "",
		CompileCmd: "",
		RunCmd:     "node {{input}}",
		Template: `const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.on('line', (line) => {
  console.log(line);
  rl.close();
});
`,
	},
	"dotnet": {
		Name:       "C#",
		Extension:  ".cs",
		Compiler:   "csc",
		CompileCmd: "csc {{input}} -out:{{output}}",
		RunCmd:     "{{output}}",
		Template: `using System;

class Main {
	static void Main() {
		int n = int.Parse(Console.ReadLine());
		Console.WriteLine(n);
	}
}`,
	},
	"ruby": {
		Name:       "Ruby",
		Extension:  ".rb",
		Compiler:   "",
		CompileCmd: "",
		RunCmd:     "ruby {{input}}",
		Template: `n = gets.to_i
puts n
`,
	},
	"php": {
		Name:       "PHP",
		Extension:  ".php",
		Compiler:   "",
		CompileCmd: "",
		RunCmd:     "php {{input}}",
		Template: `<?php
$n = intval(fgets(STDIN));
echo $n . "\n";
?>
`,
	},
	"rust": {
		Name:       "Rust",
		Extension:  ".rs",
		Compiler:   "rustc",
		CompileCmd: "rustc -o {{output}} {{input}}",
		RunCmd:     "{{output}}",
		Template: `use std::io;

fn main() {
	let mut input = String::new();
	io::stdin().read_line(&mut input).unwrap();
	let n: i32 = input.trim().parse().unwrap();
	println!("{}", n);
}`,
	},
}
