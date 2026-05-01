# Contribution Analytics Feature

This document explains the contribution analytics feature that tracks and displays member activity within projects.

## Overview

The Contribution Analytics feature provides comprehensive insights into team member activity and engagement in each project. It tracks contributions like notes created and files uploaded by each member, helping project managers and team members understand participation levels.

## Features

### 1. Analytics Dashboard
A dedicated section on the project details page displaying:
- **Overview Statistics**: Total members, notes, files, and project age
- **Activity Timeline**: Contributions over the last 7 days, 30 days, and all time
- **Top Contributors**: Leaderboard showing the top 3 most active members
- **Member Contributions Table**: Detailed breakdown for all team members

### 2. Tracked Metrics
For each team member, the system tracks:
- **Notes Created**: Number of notes authored by the member
- **Files Uploaded**: Number of files uploaded by the member
- **Total Contributions**: Combined count of notes and files
- **Join Date**: When the member joined the project

### 3. Visual Analytics
- **Gradient Cards**: Color-coded overview statistics
- **Activity Timeline**: Time-based activity breakdown
- **Leaderboard**: Medal system (🥇🥈🥉) for top contributors
- **Sortable Table**: All members with their contribution counts

## API Endpoint

### Get Project Analytics
```
GET /api/projects/:id/analytics
```

**Authentication Required**: Yes (Bearer token)

**Response Format**:
```json
{
  "success": true,
  "analytics": {
    "overview": {
      "totalMembers": 5,
      "totalNotes": 23,
      "totalFiles": 12,
      "projectAge": 45
    },
    "memberContributions": [
      {
        "user": {
          "id": "user_id",
          "username": "john_doe",
          "email": "john@example.com",
          "fullName": "John Doe"
        },
        "role": "owner",
        "notesCreated": 10,
        "filesUploaded": 5,
        "totalContributions": 15,
        "joinedAt": "2026-01-15T10:00:00.000Z"
      }
    ],
    "topContributors": [
      {
        "username": "john_doe",
        "fullName": "John Doe",
        "contributions": 15,
        "breakdown": {
          "notes": 10,
          "files": 5
        }
      }
    ],
    "activityTimeline": {
      "lastWeek": 8,
      "lastMonth": 25,
      "allTime": 35
    }
  }
}
```

## Implementation Details

### Backend Components

**File**: [controllers/projectController.js](controllers/projectController.js)

**New Functions**:
1. `exports.getProjectAnalytics` - Main analytics endpoint handler
2. `calculateContributionStats` - Helper function to compute statistics

**Logic**:
- Fetches project with populated member data
- Queries all notes for the project
- Iterates through notes and files to count contributions per member
- Calculates activity timeline based on timestamps
- Sorts members by total contributions
- Returns formatted analytics data

### Frontend Components

**Files Modified**:
- [public/pages/projectDetails.html](public/pages/projectDetails.html) - Added analytics container
- [public/js/projectDetails.js](public/js/projectDetails.js) - Added analytics loading and display logic

**New Functions**:
1. `loadProjectAnalytics(projectId)` - Fetches analytics from API
2. `displayAnalytics(analytics)` - Renders analytics UI

**UI Features**:
- Responsive grid layout
- Color-coded statistics cards
- Scrollable member table
- Medal indicators for top contributors
- Role badges for each member

### Routes

**File**: [routes/projects.js](routes/projects.js)

**New Route**:
```javascript
router.get('/:id/analytics', getProjectAnalytics);
```

**Position**: Placed after file management routes, before user search

## Usage

### For Project Members
1. Navigate to any project you're a member of
2. Scroll down to the "📈 Contribution Analytics" section
3. View your ranking and contributions

### For Project Managers
1. Use analytics to identify active contributors
2. Recognize top performers
3. Engage with members who have lower activity
4. Track project activity trends over time

## Visual Layout

### Analytics Section Structure
```
┌─────────────────────────────────────────────┐
│  📈 Contribution Analytics                  │
├─────────────────────────────────────────────┤
│                                             │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐      │
│  │  5   │ │  23  │ │  12  │ │  45  │      │
│  │Members│ │Notes │ │Files │ │Days  │      │
│  └──────┘ └──────┘ └──────┘ └──────┘      │
│                                             │
│  📅 Activity Timeline                       │
│  ┌──────────┬──────────┬──────────┐       │
│  │ 8        │ 25       │ 35       │       │
│  │ Last 7d  │ Last 30d │ All Time │       │
│  └──────────┴──────────┴──────────┘       │
│                                             │
│  ┌─────────────────┬─────────────────┐    │
│  │ 🏆 Top          │ 👥 All Members  │    │
│  │ Contributors    │                 │    │
│  │                 │                 │    │
│  │ 🥇 John (15)    │  Name | N | F | T │    │
│  │ 🥈 Jane (12)    │  John | 10| 5 |15 │    │
│  │ 🥉 Bob  (8)     │  Jane | 8 | 4 |12 │    │
│  └─────────────────┴─────────────────┘    │
└─────────────────────────────────────────────┘
```

## Permissions

- **View Analytics**: All project members and public projects
- **Included in Analytics**: All project members (including viewers)
- **Privacy**: Only contribution counts are shown, not content details

## Performance Considerations

- Analytics are calculated on-demand (not cached)
- Query optimization using MongoDB aggregation pipeline
- Suitable for projects with up to 100 members and 1000+ contributions
- For larger projects, consider implementing caching

## Future Enhancements

Potential improvements for future versions:
1. **Charts & Graphs**: Visual charts using Chart.js or D3.js
2. **Time-based Trends**: Line charts showing activity over time
3. **Contribution Heatmap**: Calendar-style activity visualization
4. **Export Analytics**: Download analytics as CSV/PDF
5. **Custom Date Ranges**: Filter analytics by specific time periods
6. **Activity Types**: Track more activities (comments, edits, etc.)
7. **Engagement Score**: Calculate overall engagement metrics
8. **Notifications**: Alert when contribution milestones are reached

## Troubleshooting

### Analytics Not Loading
- Check if you have permission to view the project
- Ensure the project exists and has data
- Check browser console for errors
- Verify server is running and accessible

### Incorrect Contribution Counts
- Verify that notes and files have proper author/uploader fields
- Check for deleted items that might still be counted
- Ensure timestamps are correct for timeline calculations

### Performance Issues
- For projects with many members/contributions, analytics may take a few seconds to load
- Consider implementing pagination for member contributions table
- Use indexes on frequently queried fields (project, author, uploadedBy)

## Database Schema Impact

No schema changes required - the feature uses existing fields:
- `Project.members` - Member list with roles
- `Project.files.uploadedBy` - File uploader tracking
- `Note.author` - Note author tracking
- Timestamps: `createdAt`, `uploadedAt`

## Testing

### Test Scenarios
1. **Empty Project**: Verify zero counts display correctly
2. **Single Member**: Test with solo contributor
3. **Multiple Members**: Test ranking and sorting
4. **No Activity**: Members with zero contributions
5. **Equal Contributions**: Tie-breaking in rankings
6. **Time Ranges**: Verify activity timeline calculations

### Manual Testing Steps
1. Create a test project with multiple members
2. Have different members create notes and upload files
3. Navigate to project details page
4. Verify analytics section displays correctly
5. Check that contribution counts match actual activity
6. Verify top contributors are sorted correctly

## Support

For issues or questions about contribution analytics:
1. Check server logs for error details
2. Verify project permissions
3. Ensure all routes are properly configured
4. Check that Note model is imported in projectController.js

## Credits

Contribution Analytics feature implemented as part of the CollabSphere project management platform.
