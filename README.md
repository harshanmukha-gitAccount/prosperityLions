# PixiJS 3x3 Slot Game with Aura Play Integration

A 3x3 slot game built with PixiJS that integrates directly with Aura Play APIs for real gaming operations.

## Features

- 3x3 slot matrix with 3 paylines
- Wild symbol substitution
- Auto-spin functionality
- Real-time balance management
- Direct integration with Aura Play gaming platform

## Architecture

This application now uses a **frontend-only architecture** that calls Aura Play APIs directly, eliminating the need for a backend server.

### API Integration

The application uses the following Aura Play endpoints:

1. **Player Creation**: `POST /internal/player/create`
   - Creates a new player session with initial balance

2. **Game Authorization**: `POST /client/player/authorize-game`
   - Authorizes the player for the specific game

3. **Game Settings**: `GET /{game}/game-setting`
   - Retrieves game configuration, paytable, and bet options

4. **Wager/Spin**: `POST /{game}/wager`
   - Executes a spin and returns results

## Setup

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy `.env.example` to `.env`
   - Update the values as needed (defaults are provided for demo)

   ```bash
   cp .env.example .env
   ```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_AURA_OPERATOR_BASE_URL` | Aura operator API base URL | `https://dev-demo-operator.aura-play.com` |
| `VITE_AURA_RGS_BASE_URL` | Aura RGS API base URL | `https://dev-rgs.aura-play.com` |
| `VITE_AURA_TENANT` | Aura tenant identifier | `agsdemo` |
| `VITE_AURA_GAME` | Game identifier | `prosperity-lion` |
| `VITE_AURA_CURRENCY` | Currency code | `USD` |
| `VITE_AURA_LANGUAGE` | Language code | `en` |
| `VITE_AURA_CREATE_BALANCE` | Initial player balance | `100000000` |

### Running the Application

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (or the next available port).

### Building for Production

```bash
npm run build
npm run preview
```

## Game Rules

1. Press **SPIN** to start the reels
2. Press **STOP** to interrupt and settle reels early
3. **AUTOSPIN** runs a selected number of automatic spins
4. Horizontal 3-of-a-kind lines award wins
5. **WILD** symbol substitutes for all other symbols

## API Service

The game API service is located in `src/services/gameApi.js` and provides the following methods:

- `gameApi.init()` - Initialize game session
- `gameApi.spin(payload)` - Execute a spin
- `gameApi.paytable()` - Get paytable information
- `gameApi.rules()` - Get game rules
- `gameApi.history(limit)` - Get spin history

## Development

### Project Structure

```
├── src/
│   ├── services/
│   │   └── gameApi.js          # Aura Play API integration
│   ├── game/
│   │   ├── SlotGame.js         # Main game logic
│   │   ├── reels/              # Reel components
│   │   └── ui/                 # UI components
│   ├── config/
│   │   └── gameConfig.js       # Game configuration
│   └── main.js                 # Application entry point
├── backend/                    # Deprecated (kept for reference)
├── public/                     # Static assets
├── .env                        # Environment configuration
└── package.json
```

### Debugging

The API service includes debug logging. Open your browser's developer console to see:
- API requests and responses
- Session state changes
- Error details

## Troubleshooting

### CORS Issues

If you encounter CORS errors, ensure that:
1. Aura Play APIs allow requests from your development origin
2. Your `.env` file has the correct API URLs

### Authentication Errors

If you see authentication errors:
1. Check that your tenant and game identifiers are correct
2. Verify that your Aura Play account has access to the APIs
3. Check the browser console for detailed error messages

### Balance Issues

If balance doesn't update correctly:
1. Check the API response in the console
2. Verify that the wager endpoint is returning the correct balance

## License

ISC