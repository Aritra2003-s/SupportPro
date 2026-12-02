import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as notificationApi from '@/api/notificationApi';

export const fetchNotifications = createAsyncThunk(
  'notifications/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await notificationApi.getNotifications(params);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load notifications');
    }
  }
);

export const markNotificationRead = createAsyncThunk(
  'notifications/markRead',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await notificationApi.markAsRead(id);
      return data.data.notification;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to mark as read');
    }
  }
);

export const markAllNotificationsRead = createAsyncThunk(
  'notifications/markAllRead',
  async (_, { rejectWithValue }) => {
    try {
      await notificationApi.markAllAsRead();
      return true;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to mark all as read');
    }
  }
);

const initialState = {
  items: [],
  unreadCount: 0,
  unreadMessages: 0,
  isLoading: false,
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    addRealtimeNotification: (state, action) => {
      const exists = state.items.some((n) => n._id === action.payload._id);
      if (!exists) {
        state.items.unshift(action.payload);
        if (!action.payload.isRead) {
          state.unreadCount += 1;
        }
      }
    },
    syncNotificationRead: (state, action) => {
      if (action.payload?.all) {
        state.items = state.items.map((n) => ({ ...n, isRead: true }));
        state.unreadCount = 0;
      } else if (action.payload?.notificationId) {
        const idx = state.items.findIndex(
          (n) => n._id === action.payload.notificationId
        );
        if (idx !== -1 && !state.items[idx].isRead) {
          state.items[idx].isRead = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      }
    },
    incrementUnreadMessages: (state) => {
      state.unreadMessages += 1;
    },
    resetUnreadMessages: (state) => {
      state.unreadMessages = 0;
    },
    clearNotifications: (state) => {
      state.items = [];
      state.unreadCount = 0;
      state.unreadMessages = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload.notifications || [];
        state.unreadCount = action.payload.unreadCount || 0;
      })
      .addCase(fetchNotifications.rejected, (state) => {
        state.isLoading = false;
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const idx = state.items.findIndex((n) => n._id === action.payload._id);
        if (idx !== -1 && !state.items[idx].isRead) {
          state.items[idx].isRead = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items = state.items.map((n) => ({ ...n, isRead: true }));
        state.unreadCount = 0;
      });
  },
});

export const {
  addRealtimeNotification,
  syncNotificationRead,
  incrementUnreadMessages,
  resetUnreadMessages,
  clearNotifications,
} = notificationSlice.actions;
export default notificationSlice.reducer;
