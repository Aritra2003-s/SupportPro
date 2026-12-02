import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as ticketApi from '@/api/ticketApi';
import * as categoryApi from '@/api/categoryApi';

export const fetchTickets = createAsyncThunk(
  'tickets/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.getTickets(params);
      return data;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load tickets');
    }
  }
);

export const fetchTicketById = createAsyncThunk(
  'tickets/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      const [ticketRes, commentsRes, activityRes] = await Promise.all([
        ticketApi.getTicketById(id),
        ticketApi.getTicketComments(id),
        ticketApi.getTicketActivity(id),
      ]);
      return {
        ticket: ticketRes.data.data.ticket,
        activities: activityRes.data.data.activities || [],
        comments: commentsRes.data.data.comments || [],
      };
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load ticket');
    }
  }
);

export const createNewTicket = createAsyncThunk(
  'tickets/create',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.createTicket(payload);
      return data.data.ticket;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to create ticket');
    }
  }
);

export const editTicket = createAsyncThunk(
  'tickets/edit',
  async ({ id, data: payload }, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.updateTicket(id, payload);
      return data.data.ticket;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update ticket');
    }
  }
);

export const removeTicket = createAsyncThunk(
  'tickets/delete',
  async (id, { rejectWithValue }) => {
    try {
      await ticketApi.deleteTicket(id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to delete ticket');
    }
  }
);

export const changeTicketStatus = createAsyncThunk(
  'tickets/updateStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.updateTicketStatus(id, status);
      return data.data.ticket;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update status');
    }
  }
);

export const changeTicketPriority = createAsyncThunk(
  'tickets/updatePriority',
  async ({ id, priority }, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.updateTicketPriority(id, priority);
      return data.data.ticket;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update priority');
    }
  }
);

export const assignTicketToAgent = createAsyncThunk(
  'tickets/assign',
  async ({ id, assignedAgent }, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.assignTicket(id, assignedAgent);
      return data.data.ticket;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to assign ticket');
    }
  }
);

export const postTicketComment = createAsyncThunk(
  'tickets/addComment',
  async (
    { ticketId, body, isInternal = false, attachments = [] },
    { rejectWithValue }
  ) => {
    try {
      const { data } = await ticketApi.addTicketComment(ticketId, {
        body,
        isInternal,
        attachments,
      });
      return data.data.comment;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to add comment');
    }
  }
);

export const fetchCategories = createAsyncThunk(
  'tickets/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await categoryApi.getCategories();
      return data.data.categories;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load categories');
    }
  }
);

export const fetchAgents = createAsyncThunk(
  'tickets/fetchAgents',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.getAgentsList();
      return data.data.agents;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load agents');
    }
  }
);

export const fetchCustomers = createAsyncThunk(
  'tickets/fetchCustomers',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await ticketApi.getCustomersList();
      return data.data.customers;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load customers');
    }
  }
);

const initialState = {
  items: [],
  meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
  currentTicket: null,
  comments: [],
  activities: [],
  categories: [],
  agents: [],
  customers: [],
  isLoading: false,
  isDetailLoading: false,
  isSubmitting: false,
  error: null,
};

const syncTicketInList = (state, updated) => {
  if (state.currentTicket?._id === updated._id) {
    state.currentTicket = updated;
  }
  const idx = state.items.findIndex((t) => t._id === updated._id);
  if (idx !== -1) state.items[idx] = updated;
};

const ticketSlice = createSlice({
  name: 'tickets',
  initialState,
  reducers: {
    clearCurrentTicket: (state) => {
      state.currentTicket = null;
      state.comments = [];
      state.activities = [];
    },
    addRealtimeComment: (state, action) => {
      const exists = state.comments.some((c) => c._id === action.payload._id);
      if (!exists) {
        state.comments.push(action.payload);
      }
    },
    updateRealtimeTicket: (state, action) => {
      syncTicketInList(state, action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTickets.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTickets.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload.data?.tickets || [];
        state.meta = action.payload.meta || initialState.meta;
      })
      .addCase(fetchTickets.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchTicketById.pending, (state) => {
        state.isDetailLoading = true;
        state.error = null;
      })
      .addCase(fetchTicketById.fulfilled, (state, action) => {
        state.isDetailLoading = false;
        state.currentTicket = action.payload.ticket;
        state.comments = action.payload.comments;
        state.activities = action.payload.activities;
      })
      .addCase(fetchTicketById.rejected, (state, action) => {
        state.isDetailLoading = false;
        state.error = action.payload;
      })

      .addCase(createNewTicket.pending, (state) => {
        state.isSubmitting = true;
      })
      .addCase(createNewTicket.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(createNewTicket.rejected, (state) => {
        state.isSubmitting = false;
      })

      .addCase(editTicket.fulfilled, (state, action) => {
        syncTicketInList(state, action.payload);
      })
      .addCase(removeTicket.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t._id !== action.payload);
      })
      .addCase(changeTicketStatus.fulfilled, (state, action) => {
        syncTicketInList(state, action.payload);
      })
      .addCase(changeTicketPriority.fulfilled, (state, action) => {
        syncTicketInList(state, action.payload);
      })
      .addCase(assignTicketToAgent.fulfilled, (state, action) => {
        syncTicketInList(state, action.payload);
      })

      .addCase(postTicketComment.pending, (state) => {
        state.isSubmitting = true;
      })
      .addCase(postTicketComment.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const exists = state.comments.some((c) => c._id === action.payload._id);
        if (!exists) state.comments.push(action.payload);
      })
      .addCase(postTicketComment.rejected, (state) => {
        state.isSubmitting = false;
      })

      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      })
      .addCase(fetchAgents.fulfilled, (state, action) => {
        state.agents = action.payload;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.customers = action.payload;
      });
  },
});

export const {
  clearCurrentTicket,
  addRealtimeComment,
  updateRealtimeTicket,
} = ticketSlice.actions;
export default ticketSlice.reducer;
