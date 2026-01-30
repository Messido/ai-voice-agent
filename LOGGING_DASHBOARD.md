# Logging Dashboard

## Overview

The Logging Dashboard is a comprehensive monitoring and debugging tool for the AI Voice Interview Platform. It provides real-time visibility into application logs, performance metrics, and system health.

## Features

### 📊 Performance Metrics Dashboard
- **Average Load Time**: Real-time performance monitoring
- **Total Requests**: API and database request tracking 
- **Error Rate**: System health monitoring with visual indicators
- **Active Users**: Current user session tracking

### 🔍 Advanced Filtering & Search
- **Full-text search** across all log fields (message, component, user ID, metadata)
- **Level filtering**: Debug, Info, Warning, Error, Critical
- **Category filtering**: Auth, Resume, Gemini, VAPI, UI, API, Database, System
- **Component filtering**: Filter by specific React components or services
- **User ID filtering**: Track logs for specific users
- **Source filtering**: Client-side vs Server-side logs
- **Date range filtering**: Time-based log analysis

### 🎨 Visual Log Display
- **Color-coded log levels** with appropriate icons
- **Category badges** for easy identification
- **Expandable log details** showing full metadata, stack traces, and context
- **Clean, professional interface** using Tailwind CSS and shadcn components

### ⚡ Real-time Features
- **Auto-refresh toggle** with 10-second intervals
- **Manual refresh** on demand
- **Live performance metrics** updates
- **Real-time filtering** without page reloads

### 📥 Data Export
- **JSON export** of filtered logs for external analysis
- **Performance metrics** included in exports
- **Filtered results** export maintains current search/filter state

### 🛡️ Error Handling
- **Graceful error states** with user-friendly messages
- **API failure recovery** with retry mechanisms  
- **Loading states** with proper visual feedback
- **Browser error tracking** and reporting

## Usage

### Accessing the Dashboard

Navigate to `/logs` in your dashboard to access the logging dashboard.

### Basic Operations

1. **View Recent Logs**: Logs are displayed by default, sorted by most recent
2. **Search Logs**: Use the search bar to find specific log entries
3. **Filter Logs**: Click "Filters" to open advanced filtering options
4. **View Log Details**: Click on any log entry to expand full details
5. **Export Data**: Click "Export" to download logs as JSON
6. **Auto Refresh**: Toggle auto-refresh for real-time monitoring

### Advanced Filtering

The dashboard supports complex filtering scenarios:

- **Multiple filters**: Combine level, category, date range, etc.
- **Date ranges**: Filter logs by specific time periods
- **User tracking**: Follow logs for specific user sessions
- **Component debugging**: Focus on specific React components or services

### Performance Monitoring

The dashboard calculates real-time metrics from the last hour of activity:

- **Load times** from actual performance metrics when available
- **Request volume** tracking for capacity planning
- **Error rates** for system health monitoring
- **User activity** for usage analytics

## Technical Implementation

### Components

- **LoggingDashboard.tsx**: Main dashboard component
- **page.tsx**: Next.js page wrapper with metadata
- **API Route**: `/api/logs` for data fetching with filtering

### Key Dependencies

- **React Hooks**: useState, useEffect, useCallback, useMemo
- **Custom Hooks**: useLogger for component lifecycle tracking
- **UI Components**: shadcn/ui Button, Badge, Input, Label
- **Icons**: Lucide React icon library
- **Styling**: Tailwind CSS for responsive design

### Data Flow

1. Component mounts and fetches initial logs via `/api/logs`
2. Filters trigger new API requests with query parameters
3. Performance metrics calculated from logs and dedicated metrics
4. Real-time updates via optional auto-refresh polling
5. Export functionality generates downloadable JSON files

### API Integration

The dashboard integrates with the existing logging infrastructure:

- **GET /api/logs**: Retrieves filtered logs with performance metrics
- **Query parameters**: Support for all filter types (level, category, etc.)
- **Response format**: Structured data with logs, metrics, and metadata
- **Error handling**: Comprehensive error responses with logging

## Browser Integration

The dashboard leverages browser APIs for enhanced functionality:

- **Performance Observer**: Automatic page load time tracking
- **Error Handling**: Global error and unhandled promise rejection tracking
- **Local Storage**: Filter preferences persistence (planned)
- **Export APIs**: File download via Blob URLs

## Security Considerations

- **Authentication**: Protected by dashboard authentication
- **Data Sanitization**: Safe handling of log metadata and user content
- **Rate Limiting**: API calls limited to prevent abuse
- **Error Privacy**: Sensitive information filtered from client-side display

## Future Enhancements

Potential improvements for the logging dashboard:

- **Real-time WebSocket updates** instead of polling
- **Advanced visualizations** with charts and graphs  
- **Alert configuration** for critical errors
- **Log retention policies** and archival
- **Advanced export formats** (CSV, Excel)
- **Saved filter presets** for common monitoring scenarios
- **Integration with external monitoring tools**

## Development Notes

When modifying the logging dashboard:

1. **Maintain type safety** with proper TypeScript interfaces
2. **Test with various data volumes** to ensure performance
3. **Consider mobile responsiveness** for on-the-go monitoring
4. **Follow existing logging patterns** for consistency
5. **Update this documentation** when adding new features

The logging dashboard is a critical tool for system monitoring and should be treated with appropriate care regarding performance, security, and user experience.