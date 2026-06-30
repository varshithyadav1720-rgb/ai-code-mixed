"""Sample Python file."""
from utils import greet

class Greeter:
    def __init__(self, name):
        self.name = name
    def hello(self):
        return greet(self.name)

def main():
    g = Greeter("world")
    print(g.hello())

if __name__ == "__main__":
    main()
