import React, { useState, useEffect } from 'react';
import { 
  format, startOfWeek, addDays, isSameDay, parseISO, 
  addWeeks, subWeeks, startOfMonth, endOfMonth, 
  endOfWeek, isSameMonth, addMonths, subMonths 
} from 'date-fns';
import './App.css';

const INITIAL_TEAM = [
  { id: '1', name: 'Chandan', color: '#10b981' }, 
  { id: '2', name: 'Kevin', color: '#3b82f6' },   
  { id: '3', name: 'David', color: '#ef4444' }    
];

// Offsets in hours relative to UTC
const ZONE_OFFSETS = { 
  'UTC': 0,
  'IST': 5.5, 
  'PST': -8, 
  'CET': 1 
};

export default function App() {
  const [chores, setChores] = useState(() => {
    try {
      const saved = localStorage.getItem('officeChores');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState(INITIAL_TEAM[0].id);
  const [frequency, setFrequency] = useState('once');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('09:00'); 
  const [timezone, setTimezone] = useState('IST'); // Task's timezone
  
  // NEW: The "Lens" through which we view the calendar
  const [viewTimezone, setViewTimezone] = useState('IST'); 

  const [viewMode, setViewMode] = useState('week');
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    localStorage.setItem('officeChores', JSON.stringify(chores));
  }, [chores]);

  // Helper: Get Absolute UTC Timestamp
  const getUniverseTime = (dateStr, timeStr, zone) => {
    if (!timeStr || !zone) return 0; 
    const dateTimeStr = `${dateStr}T${timeStr}:00`;
    const localDate = new Date(dateTimeStr);
    const offsetHours = ZONE_OFFSETS[zone] || 0;
    // Subtract offset to get UTC
    const offsetMs = offsetHours * 60 * 60 * 1000;
    return localDate.getTime() - offsetMs;
  };

  const handleAddChore = (e) => {
    e.preventDefault();
    if (!description.trim()) return;

    const sortScore = getUniverseTime(selectedDate, time, timezone);

    const newChore = {
      id: Date.now(),
      description,
      assigneeId: assignee,
      date: new Date(selectedDate).toISOString(),
      time,
      timezone,
      frequency,
      sortScore
    };

    setChores([...chores, newChore]);
    setDescription(''); 
  };

  const deleteChore = (id) => {
    setChores(chores.filter(chore => chore.id !== id));
  };

  const nextPeriod = () => {
    if (viewMode === 'week') setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addMonths(currentDate, 1));
  };

  const prevPeriod = () => {
    if (viewMode === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subMonths(currentDate, 1));
  };

  const getDaysToRender = () => {
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      return Array.from({ length: 7 }).map((_, idx) => addDays(start, idx));
    } else {
      const monthStart = startOfMonth(currentDate);
      const start = startOfWeek(monthStart, { weekStartsOn: 1 });
      const end = endOfWeek(endOfMonth(monthStart), { weekStartsOn: 1 });
      const days = [];
      let day = start;
      while (day <= end) { days.push(day); day = addDays(day, 1); }
      return days;
    }
  };

  const daysToRender = getDaysToRender();
  
  // Title now shows which Timezone we are viewing
  const headerTitle = viewMode === 'week' 
    ? `Week of ${format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'MMM d')}`
    : format(currentDate, 'MMMM yyyy');

  // CORE LOGIC: Convert a Task's "Native Time" to "View Time"
  const getRenderInfo = (chore) => {
    // 1. Get the task's absolute UTC time
    const utcTime = chore.sortScore;
    
    // 2. Add the VIEW's offset to get the "Visual Time"
    const viewOffsetHours = ZONE_OFFSETS[viewTimezone];
    const viewOffsetMs = viewOffsetHours * 60 * 60 * 1000;
    const visualDateObj = new Date(utcTime + viewOffsetMs);

    // 3. Return the formatting info needed for rendering
    return {
      visualDateObj, // Object for date comparison
      displayTime: format(visualDateObj, 'HH:mm'), // String for label
      topMinutes: (visualDateObj.getHours() * 60) + visualDateObj.getMinutes() // Number for positioning
    };
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-left">
           <button onClick={prevPeriod} className="nav-btn">← Prev</button>
           <button onClick={nextPeriod} className="nav-btn">Next →</button>
           <div className="title-group">
             <h1 className="header-title">{headerTitle}</h1>
             <span className="viewing-badge">Viewing in {viewTimezone}</span>
           </div>
        </div>

        <div className="header-right">
          {/* NEW: View Timezone Selector */}
          <select 
            className="view-tz-select"
            value={viewTimezone}
            onChange={(e) => setViewTimezone(e.target.value)}
          >
            <option value="IST">View: IST</option>
            <option value="PST">View: PST</option>
            <option value="CET">View: CET</option>
            <option value="UTC">View: UTC</option>
          </select>

          <div className="view-toggle">
            <button className={`toggle-btn ${viewMode === 'week' ? 'active' : ''}`} onClick={() => setViewMode('week')}>Week</button>
            <button className={`toggle-btn ${viewMode === 'month' ? 'active' : ''}`} onClick={() => setViewMode('month')}>Month</button>
          </div>
        </div>
      </header>

      <div className="control-panel">
        <form onSubmit={handleAddChore}>
          <input type="text" placeholder="Task name..." value={description} onChange={(e) => setDescription(e.target.value)} required />
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="date-input" required />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="time-input" required />
          
          {/* Task Timezone (Static) */}
          <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="timezone-select">
            <option value="IST">IST</option>
            <option value="PST">PST</option>
            <option value="CET">CET</option>
            <option value="UTC">UTC</option>
          </select>

          <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            {INITIAL_TEAM.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
          </select>
          <select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            <option value="once">Once</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
          <button type="submit">Add</button>
        </form>
      </div>

      <div className={`main-layout ${viewMode}-mode`}>
        
        {/* TIME SIDEBAR (Left) */}
        {viewMode === 'week' && (
          <div className="time-sidebar">
             <div className="time-header-spacer"></div>
             {Array.from({ length: 24 }).map((_, hour) => (
               <div key={hour} className="time-slot-label">
                 {format(new Date().setHours(hour, 0), 'h a')}
               </div>
             ))}
          </div>
        )}

        {/* CALENDAR GRID */}
        <div className={`calendar-grid ${viewMode}-view`}>
          {daysToRender.map((day) => {
            const isOutsideMonth = viewMode === 'month' && !isSameMonth(day, currentDate);
            
            // FILTER & TRANSFORM TASKS
            const dayChores = chores.map(chore => {
               // Calculate where this task sits in the CURRENT VIEW
               const { visualDateObj, displayTime, topMinutes } = getRenderInfo(chore);
               return { ...chore, visualDateObj, displayTime, topMinutes };
            }).filter(chore => {
               // Does the TRANSFOMRED date match this column?
               const isSameDayMatch = isSameDay(chore.visualDateObj, day);
               const isDaily = chore.frequency === 'daily';
               const isWeekly = chore.frequency === 'weekly' && chore.visualDateObj.getDay() === day.getDay();
               return isSameDayMatch || isDaily || isWeekly;
            }).sort((a, b) => a.topMinutes - b.topMinutes);

            return (
              <div key={day.toString()} className={`day-column ${isOutsideMonth ? 'outside-month' : ''}`}>
                <div className="day-header">
                  <span className="day-name">{format(day, 'E')}</span>
                  <span className="day-date">{format(day, 'd')}</span>
                </div>
                
                <div className="day-content">
                  {viewMode === 'week' ? (
                    <>
                      {Array.from({ length: 24 }).map((_, i) => (
                        <div key={i} className="grid-line" style={{ top: `${i * 60}px` }}></div>
                      ))}
                      
                      {dayChores.map(chore => {
                        const person = INITIAL_TEAM.find(p => p.id === chore.assigneeId);
                        return (
                          <div 
                            key={chore.id} 
                            className="chore-card week-card"
                            style={{ 
                              top: `${chore.topMinutes}px`,
                              height: '55px',
                              borderLeft: `5px solid ${person?.color}`,
                              backgroundColor: `${person?.color}20`
                            }}
                          >
                            <div className="chore-time">
                              {/* Show the time in the CURRENT VIEW */}
                              {chore.displayTime}
                            </div>
                            <div className="chore-text">{chore.description}</div>
                            <button onClick={() => deleteChore(chore.id)} className="delete-btn">×</button>
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    /* Month view (Simplified List) */
                    dayChores.map(chore => {
                      const person = INITIAL_TEAM.find(p => p.id === chore.assigneeId);
                      return (
                        <div key={chore.id} className="chore-card" style={{ borderLeft: `5px solid ${person?.color}` }}>
                          <div className="chore-time">{chore.displayTime}</div>
                          <div className="chore-text">{chore.description}</div>
                          <button onClick={() => deleteChore(chore.id)} className="delete-btn">×</button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}