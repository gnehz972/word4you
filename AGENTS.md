# AGENT.md

This file provides guidance to AI coding assistants when working with code in this repository.

## Project Overview

Word4You is an AI-powered vocabulary learning and collection tool that helps users build personalized vocabulary notebooks. The project consists of two main implementations:

1. **Rust CLI** (`word4you-cli/`) - A fast, native command-line tool built in Rust
2. **Raycast Extension** (`word4you-extension-raycast/`) - A macOS Raycast integration for quick access

Both implementations share the same core functionality: querying words/phrases/sentences via AI APIs, storing results in a markdown vocabulary notebook, and optionally syncing via Git.

## Architecture

### Rust CLI (`word4you-cli/`)

**Language**: Rust (Edition 2021)  
**Entry Point**: `src/main.rs`

Key modules:
- `ai_client.rs` - Abstract AI client trait
- `gemini_client.rs` - Google Gemini API implementation
- `qwen_client.rs` - Alibaba QWEN API implementation
- `text_processor.rs` - Core text processing and classification logic
- `prompt_templates.rs` - AI prompt templates for different input types
- `config.rs` - Configuration loading (env vars or TOML file)
- `config_manager.rs` - Interactive configuration setup
- `git_utils.rs` - Git operations (init, commit, push)
- `git_section_sync.rs` - Smart Git conflict resolution
- `utils.rs` - Utility functions (vocabulary parsing, file operations)

**CLI Commands**:
```
word4you                           # Interactive mode
word4you query <text>              # Learn a word/phrase/sentence
word4you compose                   # Compose sentences with random saved words
word4you compose <word1> <word2>   # Compose with specific words
word4you save <content>            # Save content to notebook
word4you delete <timestamp>        # Delete entry by timestamp
word4you update <ts> --content <c> # Update entry
word4you config                    # Configure settings
word4you test                      # Test API connection
```

### Raycast Extension (`word4you-extension-raycast/`)

**Language**: TypeScript + React  
**Framework**: Raycast API  
**Entry Points**: 
- `src/learn-word.tsx` - Main word learning command
- `src/compose-words.tsx` - Sentence composition command

Key directories:
- `src/components/` - React UI components
- `src/hooks/` - Custom React hooks for state management
- `src/services/` - Business logic (CLI manager, definition parsing)
- `src/views/` - View components for different states
- `src/types/` - TypeScript type definitions
- `src/utils/` - Utility functions

**Data Flow**:
1. User enters text → Raycast extension
2. Extension calls word4you CLI with `query --raw` flag
3. CLI returns markdown response
4. Extension parses and displays result
5. User can save/update/delete entries

## Data Model

### MdDefinition (TypeScript)
```typescript
interface MdDefinition {
  text: string;          // The queried word/phrase
  pronunciation: string; // Phonetic symbols
  definition: string;    // English definition
  chinese: string;       // Chinese translation
  example_en: string;    // English example sentence
  example_zh: string;    // Chinese example sentence
  tip: string;           // Usage tips
  raw_output: string;    // Full markdown output
  timestamp: string;     // Entry timestamp
}
```

### Config (Rust)
```rust
struct Config {
  ai_provider: String,              // "gemini" or "qwen"
  gemini_api_key: String,
  gemini_model_name: String,        // Default: "gemini-2.5-flash-lite"
  qwen_api_key: String,
  qwen_model_name: String,          // Default: "qwen-flash"
  vocabulary_notebook_file: String, // Full path to vocabulary_notebook.md
  git_enabled: bool,
  git_remote_url: Option<String>,
}
```

## Directory Structure Pattern

All vocabulary data is stored in a consistent structure:
```
{VOCABULARY_BASE_DIR}/
└── word4you/
    ├── .git/                    # Git repository (auto-initialized if enabled)
    └── vocabulary_notebook.md   # Vocabulary storage (markdown format)
```

## Development Commands

### Rust CLI
```bash
cd word4you-cli
cargo build              # Debug build
cargo build --release    # Release build (optimized)
cargo test               # Run tests
cargo fmt                # Format code
cargo clippy             # Lint code
./target/release/word4you <args>  # Run release binary
```

### Raycast Extension
```bash
cd word4you-extension-raycast
npm install              # Install dependencies
npm run dev              # Development mode
npm run build            # Build for production
npm run lint             # Lint code
npm run fix-lint         # Auto-fix lint issues
npm run publish          # Publish to Raycast Store
```

## Configuration

### Environment Variables (CLI)
- `WORD4YOU_AI_PROVIDER` - AI provider ("gemini" or "qwen")
- `WORD4YOU_GEMINI_API_KEY` - Google Gemini API key
- `WORD4YOU_GEMINI_MODEL_NAME` - Gemini model name
- `WORD4YOU_QWEN_API_KEY` - Alibaba QWEN API key
- `WORD4YOU_QWEN_MODEL_NAME` - QWEN model name
- `WORD4YOU_VOCABULARY_BASE_DIR` - Base directory for vocabulary storage
- `WORD4YOU_GIT_ENABLED` - Enable Git integration ("true"/"false")
- `WORD4YOU_GIT_REMOTE_URL` - Git remote URL for syncing

### TOML Config File (CLI)
Located at `~/.config/word4you/config.toml` (alternative to env vars)

### Raycast Preferences
Configured via Raycast Extension Settings UI

## Code Conventions

### Rust
- Use `anyhow::Result` for error handling
- Use `clap` derive macros for CLI argument parsing
- Use `async-trait` for async trait definitions
- Use `console` and `dialoguer` for terminal UI
- Use `termimad` for markdown rendering

### TypeScript/React
- Use functional components with hooks
- Prefix hook files with `use` (e.g., `useComposeWords.ts`)
- Use Raycast API components (`List`, `Detail`, `Action`, etc.)
- Handle loading/error/empty states with dedicated view components

## Important Notes

1**Commit Message Format**: When committing, attach raw user prompts from the session to commit messages

2**CLI Raw Mode**: The `--raw` flag outputs unformatted AI response for programmatic consumption (used by Raycast extension)

3**Vocabulary Format**: Entries in `vocabulary_notebook.md` are markdown sections with timestamps that enable update/delete operations


## Testing

- **Rust**: `cargo test` - runs unit tests
- **Raycast**: Manual testing via `npm run dev`


