#!/bin/bash

# Twitter Maxxing Runner Script
# Launches Claude Code for long-running discovery sessions

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}"
echo "╔════════════════════════════════════════════════╗"
echo "║         Twitter Maxxing Runner                 ║"
echo "╚════════════════════════════════════════════════╝"
echo -e "${NC}"

# Check if server is running
check_server() {
    if curl -s http://localhost:5555/api/accounts > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Dashboard server is running${NC}"
        return 0
    else
        echo -e "${YELLOW}! Dashboard server is not running${NC}"
        return 1
    fi
}

# Start server if needed
start_server() {
    echo -e "${YELLOW}Starting dashboard server...${NC}"
    npm start &
    SERVER_PID=$!
    sleep 2
    if check_server; then
        echo -e "${GREEN}Server started (PID: $SERVER_PID)${NC}"
    else
        echo -e "${RED}Failed to start server${NC}"
        exit 1
    fi
}

# Show usage
usage() {
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  discover    Run a single discovery cycle"
    echo "  loop        Run continuous discovery (with ralph-wiggum)"
    echo "  post        Post approved drafts"
    echo "  server      Start the dashboard server only"
    echo "  help        Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 discover     # Run one discovery cycle"
    echo "  $0 loop 10      # Run 10 discovery iterations"
    echo "  $0 post         # Post all approved drafts"
}

# Main command handler
case "${1:-help}" in
    discover)
        check_server || start_server
        echo -e "${GREEN}Starting discovery cycle...${NC}"
        echo ""
        claude --print "Run a discovery cycle for the active account. Search for relevant content based on the account's mission, identify high-value posts, and generate draft replies. Save everything to state files."
        ;;

    loop)
        ITERATIONS="${2:-5}"
        check_server || start_server
        echo -e "${GREEN}Starting continuous discovery ($ITERATIONS iterations)...${NC}"
        echo ""
        echo "Note: For long-running loops, consider using ralph-wiggum plugin:"
        echo "  /plugin install ralph-wiggum@claude-plugins-official"
        echo "  /ralph-loop \"Run discovery cycles\" --max-iterations $ITERATIONS"
        echo ""
        claude --print "Run $ITERATIONS discovery cycles for the active account, with appropriate pacing between each cycle. For each cycle: search for relevant content, identify high-value posts, generate draft replies, and save to state files."
        ;;

    post)
        check_server || start_server
        echo -e "${GREEN}Posting approved drafts...${NC}"
        echo ""
        claude --print "Post all approved drafts for the active account. Navigate to each post, type the approved reply, and post it. Respect pacing guidelines between posts."
        ;;

    server)
        if check_server; then
            echo -e "${YELLOW}Server already running at http://localhost:5555${NC}"
        else
            echo -e "${GREEN}Starting server...${NC}"
            npm start
        fi
        ;;

    help|--help|-h)
        usage
        ;;

    *)
        echo -e "${RED}Unknown command: $1${NC}"
        echo ""
        usage
        exit 1
        ;;
esac
