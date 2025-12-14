# XML RSS Feed Parser Application

A modern, full-stack RSS feed parser application with a React frontend and ASP.NET Core backend.

## 📋 Features

### Core Functionality
- **URL Validation**: Client-side and server-side validation of RSS feed URLs
- **Multi-Format Support**: Parses both RSS 2.0 and Atom feeds
- **Beautiful UI**: Modern, responsive design with dark theme
- **Advanced Table**: Sortable, filterable, and paginated data grid using TanStack Table with inline editing
- **XML Export**: Export edited RSS feeds as RSS 2.0 or Atom XML files
- **Error Handling**: Comprehensive error handling with type-specific error messages
- **CORS-Free**: Backend handles all external HTTP requests, eliminating CORS issues

### Performance & Reliability
- **Caching**: 15-minute memory cache for parsed feeds (35x performance improvement)
- **Rate Limiting**: 60 requests/min general, 20 requests/min for parse endpoint
- **Debounced Search**: 300ms debounce prevents excessive re-renders
- **Health Checks**: Built-in health monitoring endpoints
- **Offline Support**: Graceful handling of offline scenarios with user feedback

### Developer Experience
- **Comprehensive Testing**: 145 backend tests (96.68% coverage), 421 frontend tests (100% coverage)
- **API Documentation**: Full Swagger/OpenAPI documentation
- **Structured Logging**: Serilog with request/response timing
- **Error Boundaries**: React error boundaries for graceful failure handling
- **Toast Notifications**: User-friendly feedback with react-hot-toast

## 🏗️ Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────┐
│  React Frontend │  HTTP   │  ASP.NET Backend │  HTTP   │  RSS Feeds  │
│  (Port 5173)    │ ──────> │  (Port 5263)     │ ──────> │  (External) │
└─────────────────┘         └──────────────────┘         └─────────────┘
```

### Backend (ASP.NET Core)
- **Controllers**: REST API endpoints for RSS parsing and XML export
- **Services**: 
  - `RSSParserService`: RSS/Atom feed parsing with caching
  - `XMLExportService`: RSS 2.0 and Atom XML generation
  - `RSSParserHealthCheck`: Health check implementation
- **Models**: Strong-typed data models with nullable reference types
- **Middleware**: Rate limiting, CORS, request/response logging
- **Features**: Caching, health checks, Swagger documentation

### Frontend (React + TypeScript)
- **Components**: Modular UI components
  - `EditableRSSTable`: Inline editing with validation
  - `RSSForm`: URL input with validation
  - `ErrorBoundary`: Error handling wrapper
  - `ErrorDisplay`: Type-specific error messages
  - `LoadingSpinner` & `TableSkeleton`: Loading states
  - `OnlineStatusIndicator`: Connection status
- **Context**: State management with React Context + useReducer
- **Services**: API client with axios and interceptors
- **Hooks**: `useDebounce`, `useOnlineStatus` for enhanced UX
- **Utils**: Zod validation schemas, XSS sanitization
- **Types**: TypeScript interfaces matching backend models

## 🚀 Getting Started

### Prerequisites
- .NET 9.0 SDK or later
- Node.js 18+ and npm
- Modern web browser

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd XML-App-Backend
   ```

2. Restore dependencies:
   ```bash
   dotnet restore
   ```

3. Run the backend:
   ```bash
   dotnet run
   ```

   Backend will start on: `http://localhost:5263`

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd XML-App-Frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

   Frontend will start on: `http://localhost:5173`

## 📡 API Endpoints

### Health Check
```
GET /api/XML/health
```
Returns server health status with timestamp and RSS parser service status.

**Response:**
```json
{
  "status": "Healthy",
  "timestamp": "2025-12-14T01:23:45Z",
  "checks": {
    "self": "Healthy",
    "rss_parser": "Healthy"
  }
}
```

### Parse RSS Feed
```
GET /api/XML/parse?url={rss_url}
```

**Rate Limit:** 20 requests per minute

**Request Parameters:**
- `url` (string, required): RSS feed URL (must be HTTP/HTTPS)

**Success Response:**
```json
{
  "success": true,
  "data": {
    "title": "Feed Title",
    "description": "Feed Description",
    "link": "https://example.com",
    "items": [
      {
        "id": "unique-id",
        "title": "Article Title",
        "link": "https://example.com/article",
        "description": "Article description...",
        "pubDate": "2025-12-13T...",
        "author": "Author Name",
        "category": ["Tech", "News"]
      }
    ]
  },
  "errorMessage": null,
  "errorType": null
}
```

**Error Response:**
```json
{
  "success": false,
  "data": null,
  "errorMessage": "Error description",
  "errorType": "validation|network|parsing|unknown"
}
```

### Export RSS Feed to XML
```
POST /api/XML/export
Content-Type: application/json
```

**Request Body:**
```json
{
  "feed": {
    "title": "My Feed",
    "description": "Feed description",
    "link": "https://example.com",
    "items": [
      {
        "id": "1",
        "title": "Article Title",
        "link": "https://example.com/article",
        "description": "Article content",
        "pubDate": "2025-12-14T10:00:00Z",
        "author": "Author Name",
        "category": ["Tech"]
      }
    ]
  },
  "format": "rss2.0"
}
```

**Format Options:**
- `rss2.0`: RSS 2.0 format (default)
- `atom`: Atom 1.0 format

**Success Response:**
Returns XML file download with proper content-type and filename.
```

## 🎨 UI Components

### RSSForm
- URL input with real-time validation
- Example RSS feed buttons (BBC News, NY Times, Reddit Programming)
- Loading state during fetch with animated spinner
- Client-side validation using Zod schemas
- Accessible with ARIA labels and keyboard navigation
- Error messages with visual feedback

### EditableRSSTable (formerly RSSTable)
- **Inline Editing**: Click any cell to edit (Title, Description, Link, Author, Categories)
- **Real-time Validation**: Field-level validation with error display
- **Sortable Columns**: Click headers to sort (Title, Published Date, Author)
- **Global Search**: Debounced search (300ms) across all fields
- **Pagination**: 10, 20, 30, 50 items per page options
- **Export Functionality**: Download as RSS 2.0 or Atom XML
- **Responsive Design**: Horizontal scroll on mobile, optimized for all screen sizes
- **Toast Notifications**: Success/error feedback for all actions
- **Columns**:
  - **Title** (editable, required, max 200 chars)
  - **Description** (editable, max 500 chars, shows first 150)
  - **Link** (editable, URL validation, nullable)
  - **Published Date** (formatted display)
  - **Author** (editable, max 100 chars)
  - **Categories** (editable, displayed as pills/tags)

### ErrorBoundary
- Catches React component errors
- Displays user-friendly error message
- Shows error details in development mode
- "Try Again" and "Reload Page" recovery options
- Optional custom fallback UI
- Error reporting callback support

### ErrorDisplay
- Type-specific icons (🌐 Network, 📄 Parsing, ⚠️ Validation, ❌ Unknown)
- Contextual suggestions for each error type
- Dismissible interface with smooth animation
- Shake animation on appearance
- Accessible with ARIA roles

### LoadingSpinner & TableSkeleton
- Multi-ring animated spinner for button states
- Skeleton loading for table rows
- Customizable loading messages
- Accessible with ARIA labels
- Smooth fade-in/out transitions

### OnlineStatusIndicator
- Real-time connection status monitoring
- Visual indicator (green dot = online, red dot = offline)
- Toast notification on connection change
- Uses browser's `navigator.onLine` API

## 🧪 Testing

### Backend Tests
```bash
cd XML-App-Backend-Tests
dotnet test
```

**Test Coverage:**
- **145 tests** passing with **96.68% code coverage**
- **Test Frameworks**: xUnit, Moq, FluentAssertions
- **Test Categories**:
  - Controller tests (XMLControllerTests.cs)
  - Service tests (RSSParserServiceTests.cs, XMLExportServiceTests.cs)
  - Integration tests with mocked HTTP clients
  - Edge cases (encodings, special characters, large feeds)
  - Error scenarios (network failures, malformed XML)
  - Validation tests (URL, XML, feed structure)

### Frontend Tests
```bash
cd XML-App-Frontend
npm test              # Watch mode
npm run test:run      # Run once
npm run test:coverage # With coverage report
npm run test:ui       # Visual UI
```

**Test Coverage:**
- **421 tests** passing with **100% code coverage**
- **Test Frameworks**: Vitest, React Testing Library, MSW (Mock Service Worker)
- **Test Categories**:
  - Component tests (EditableRSSTable, RSSForm, ErrorBoundary, etc.)
  - Hook tests (useDebounce, useOnlineStatus)
  - Service tests (api.service, validation)
  - Context tests (RSSContext state management)
  - Integration tests (full user workflows)
  - Accessibility tests (ARIA, keyboard navigation)

Tests:
- Health endpoint
- Reddit RSS feed parsing
- NY Times RSS feed parsing

### Example RSS Feeds
- **BBC News**: `https://feeds.bbci.co.uk/news/rss.xml`
- **NY Times**: `https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml`
- **Reddit Programming**: `https://www.reddit.com/r/programming/.rss`

## 🛠️ Technologies

### Backend
- **ASP.NET Core 9.0** - Web framework
- **C#** with nullable reference types enabled
- **System.Xml.Linq** - XML parsing
- **HttpClient** - RSS feed fetching
- **Microsoft.Extensions.Caching.Memory** - In-memory caching
- **Microsoft.AspNetCore.RateLimiting** - Rate limiting middleware
- **Microsoft.Extensions.Diagnostics.HealthChecks** - Health monitoring
- **Serilog** - Structured logging
- **Swashbuckle.AspNetCore** - Swagger/OpenAPI documentation

### Frontend
- **React 19.2.0** - UI library
- **TypeScript 5.9.3** - Type safety
- **Vite 7.2.4** - Build tool with HMR
- **@tanstack/react-table 8.21.3** - Advanced data grid
- **axios 1.13.2** - HTTP client
- **zod 4.1.13** - Schema validation
- **react-hot-toast 2.6.0** - Toast notifications

### Development & Testing
- **xUnit** - Backend testing framework
- **Moq** - Mocking library
- **FluentAssertions** - Assertion library
- **Vitest 4.0.15** - Frontend testing framework
- **React Testing Library 16.3.0** - Component testing
- **MSW 2.12.4** - API mocking
- **@vitest/coverage-v8** - Coverage reporting
- **ESLint** - Code linting
- **TypeScript ESLint** - TypeScript linting

## 📁 Project Structure

```
XML-Application/
├── XML-App-Backend/
│   ├── Controllers/
│   │   └── XMLController.cs           # API endpoints (parse, export, health)
│   ├── Models/
│   │   └── RSSModels.cs                # Data models (RSSFeed, RSSItem, etc.)
│   ├── Services/
│   │   ├── RSSParserService.cs         # RSS/Atom parsing with caching
│   │   ├── XMLExportService.cs         # RSS 2.0 & Atom XML generation
│   │   └── RSSParserHealthCheck.cs     # Health check implementation
│   ├── Properties/
│   │   └── launchSettings.json         # Server configuration
│   ├── Program.cs                      # App entry point, DI, middleware
│   ├── appsettings.json                # Configuration
│   ├── appsettings.Development.json    # Dev configuration
│   └── XML-App-Backend.csproj
│
├── XML-App-Backend-Tests/
│   ├── Controllers/
│   │   └── XMLControllerTests.cs       # Controller tests
│   ├── Services/
│   │   ├── RSSParserServiceTests.cs    # Parser tests
│   │   └── XMLExportServiceTests.cs    # Export tests
│   └── XML-App-Backend-Tests.csproj    # Test project (145 tests)
│
├── XML-App-Frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── EditableRSSTable.tsx     # Main table with inline editing
│   │   │   ├── EditableRSSTable.css
│   │   │   ├── RSSForm.tsx              # URL input form
│   │   │   ├── RSSForm.css
│   │   │   ├── ErrorBoundary.tsx        # Error boundary wrapper
│   │   │   ├── ErrorBoundary.css
│   │   │   ├── ErrorDisplay.tsx         # Error messages
│   │   │   ├── ErrorDisplay.css
│   │   │   ├── LoadingSpinner.tsx       # Loading animation
│   │   │   ├── LoadingSpinner.css
│   │   │   ├── TableSkeleton.tsx        # Skeleton loader
│   │   │   ├── TableSkeleton.css
│   │   │   ├── OnlineStatusIndicator.tsx # Connection status
│   │   │   └── OnlineStatusIndicator.css
│   │   ├── context/
│   │   │   └── RSSContext.tsx           # State management (useReducer)
│   │   ├── services/
│   │   │   └── api.service.ts           # API client with interceptors
│   │   ├── types/
│   │   │   └── rss.types.ts             # TypeScript interfaces
│   │   ├── utils/
│   │   │   ├── rssValidation.ts         # Zod schemas, XSS prevention
│   │   │   └── validation.ts            # URL validation
│   │   ├── hooks/
│   │   │   ├── useDebounce.ts           # Debounce hook
│   │   │   └── useOnlineStatus.ts       # Online/offline detection
│   │   ├── test/
│   │   │   ├── setup.ts                 # Test configuration
│   │   │   ├── EditableRSSTable.test.tsx  # 59 tests
│   │   │   ├── ErrorBoundary.test.tsx     # 33 tests
│   │   │   ├── RSSForm.test.tsx           # 24 tests
│   │   │   ├── LoadingSpinner.test.tsx    # 7 tests
│   │   │   ├── TableSkeleton.test.tsx     # 36 tests
│   │   │   ├── OnlineStatusIndicator.test.tsx  # 35 tests
│   │   │   ├── ErrorDisplay.test.tsx      # 13 tests
│   │   │   ├── RSSContext.test.tsx        # 27 tests
│   │   │   ├── api.service.test.ts        # 71 tests
│   │   │   ├── rssValidation.test.ts      # 68 tests
│   │   │   ├── validation.test.ts         # 12 tests
│   │   │   ├── useDebounce.test.ts        # 21 tests
│   │   │   ├── useOnlineStatus.test.ts    # 8 tests
│   │   │   └── toastNotifications.test.tsx  # 7 tests
│   │   ├── App.tsx                      # Root component
│   │   ├── App.css                      # App styles
│   │   ├── main.tsx                     # Entry point
│   │   └── index.css                    # Global styles
│   ├── public/                          # Static assets
│   ├── coverage/                        # Test coverage reports
│   ├── package.json                     # Dependencies & scripts
│   ├── package-lock.json                # Lock file
│   ├── vite.config.ts                   # Vite configuration
│   ├── vitest.config.ts                 # Vitest configuration
│   ├── tsconfig.json                    # TypeScript config
│   ├── tsconfig.app.json                # App TypeScript config
│   ├── tsconfig.node.json               # Node TypeScript config
│   ├── eslint.config.js                 # ESLint configuration
│   ├── index.html                       # HTML entry point
│   ├── .gitignore                       # Git ignore rules
│   └── README.md                        # Frontend documentation
│
├── test-backend.sh                      # Backend manual test script
└── README.md                            # This file
```

## 🔧 Configuration

### Backend Port
Default: `5263` (configured in `Properties/launchSettings.json`)

### Frontend Port
Default: `5173` (auto-assigned by Vite)

### Rate Limiting
- **General Endpoints**: 60 requests per minute
- **Parse Endpoint**: 20 requests per minute (more resource-intensive)

### Caching
- **Duration**: 15 minutes for parsed RSS feeds
- **Type**: In-memory cache
- **Performance**: ~35x speedup for cached requests

### CORS Configuration
Backend allows requests from:
- `http://localhost:5173` (Vite default)
- `http://localhost:5174` (Vite alternate)
- `http://localhost:3000` (Create React App)

To modify, update `Program.cs` in the backend.

### API Base URL
Frontend API client defaults to `http://localhost:5263`

To override, set environment variable:
```bash
VITE_API_URL=http://your-backend-url
```

### Logging
- **Backend**: Serilog with console and file sinks
- **Log Levels**: Information, Warning, Error
- **Request Logging**: Includes timing and status codes

## 🎯 Validation & Error Handling

### URL Validation
- **Required**: URL cannot be empty
- **Format**: Must be valid URL format
- **Protocol**: Must use HTTP or HTTPS only

### Error Types
1. **Validation**: Invalid URL format or missing required fields
2. **Network**: Connection timeout, DNS errors, HTTP errors
3. **Parsing**: Invalid XML structure, unsupported feed format
4. **Unknown**: Unexpected server errors

### Edge Cases Handled
- Empty RSS feeds
- Malformed XML
- Missing required elements (title, link, description)
- Namespaced XML elements (content:encoded, dc:creator, atom:*)
- HTML content in descriptions (CDATA sections)
- BOM (Byte Order Mark) characters in XML
- Network timeouts (30 seconds)
- HTTP error codes (400, 401, 403, 404, 500, etc.)
- Very long text content (truncation and handling)
- Special characters and Unicode
- Multiple encodings (UTF-8, UTF-16, ISO-8859-1)
- Large feeds (performance optimization)
- Null/empty optional fields (link can be null)
- XSS attempts (input sanitization)

## 🚧 Project Status

### ✅ Completed Features (Phase 1)
- ✅ RSS/Atom feed parsing and display
- ✅ Inline editing of grid/table data with validation
- ✅ Export edited data as XML file (RSS 2.0 & Atom)
- ✅ Comprehensive error handling and user feedback
- ✅ Performance optimization (caching, debouncing)
- ✅ Rate limiting and security measures
- ✅ Health monitoring and logging
- ✅ Extensive test coverage (566 total tests)
- ✅ Offline support and connection monitoring
- ✅ Toast notifications for user actions
- ✅ Loading states and skeleton loaders
- ✅ Responsive design for all screen sizes
- ✅ Accessibility features (ARIA, keyboard nav)

### 📋 Future Enhancements (Phase 2)
- ⏳ Import custom XML files
- ⏳ Save/load feed collections (local storage/database)
- ⏳ User authentication and authorization
- ⏳ Feed categories and tagging
- ⏳ Search history
- ⏳ Dark/light theme toggle
- ⏳ RSS feed subscription management
- ⏳ Real-time feed updates (WebSockets)
- ⏳ Docker containerization
- ⏳ CI/CD pipeline setup

## 📝 Code Quality & Best Practices

### Backend
- **TypeScript**: C# with nullable reference types enabled
- **SOLID Principles**: Clean architecture with proper separation of concerns
- **Dependency Injection**: Built-in ASP.NET Core DI container
- **Error Handling**: Comprehensive try-catch with structured logging
- **Validation**: Multiple validation layers (URL, XML, feed structure)
- **Documentation**: XML documentation comments on all public APIs
- **Testing**: 145 tests with 96.68% code coverage
- **Security**: Rate limiting, input validation, XSS prevention
- **Performance**: Memory caching, async/await, efficient LINQ queries
- **Logging**: Serilog structured logging with request/response timing
- **API Documentation**: Full Swagger/OpenAPI integration
- **Health Checks**: Built-in health monitoring endpoints

### Frontend
- **TypeScript**: Strict mode enabled, no `any` types
- **React Best Practices**: Functional components, custom hooks, Context API
- **Error Boundaries**: Comprehensive error handling
- **Validation**: Zod schemas with type inference
- **Performance**: Debounced search, memoization, efficient re-renders
- **Accessibility**: ARIA labels, keyboard navigation, focus management
- **Responsive Design**: Mobile-first approach with breakpoints
- **Testing**: 421 tests with 100% code coverage
- **State Management**: useReducer for predictable state updates
- **API Layer**: Axios with interceptors for error handling
- **Toast Notifications**: User-friendly feedback for all actions

### Development Workflow
- **Linting**: ESLint with TypeScript rules
- **Type Checking**: Full TypeScript strict mode
- **Code Formatting**: Consistent code style
- **Git Workflow**: Feature branches, clear commit messages
- **Testing**: TDD approach with comprehensive test suites
- **Documentation**: README, inline comments, API docs

## 🐛 Known Issues

Currently no known blocking issues. All 566 tests passing (145 backend + 421 frontend).

### Minor Notes
- Link fields in RSS items are now nullable (can be `null` instead of empty string)
- Large feeds (>1000 items) may take a few seconds to render initially
- Cached feeds expire after 15 minutes, requiring re-fetch

## 📄 License

This project is created for educational purposes.

## 👨‍�💻 Development Team

Created as part of an XML application development exercise.

### Project Statistics
- **Total Lines of Code**: ~3,400 (1,287 backend + 2,122 frontend)
- **Total Tests**: 566 (145 backend + 421 frontend)
- **Test Coverage**: Backend 96.68%, Frontend 100%
- **Source Files**: 39 (6 backend C# + 33 frontend TS/TSX)
- **Components**: 7 React components
- **Custom Hooks**: 2 (useDebounce, useOnlineStatus)
- **API Endpoints**: 3 (parse, export, health)

---

**Last Updated**: December 14, 2025
