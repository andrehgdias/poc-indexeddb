import './style.css'

type Book = {
    id?: number,
    title: string,
    author: string,
}
const DEFAULT_BOOKS: Book[] = [
    {
        title: "Book of truth",
        author: "Good author",
    },
    {
        title: "Book of lies",
        author: "Bad author",
    }
]
const BOOKS_STORE_NAME: string = 'Books'

let db:IDBDatabase | null = null

const submitButton = document.getElementById('submit') as HTMLButtonElement
const titleInput = document.getElementById("title") as HTMLInputElement
const authorInput: HTMLInputElement = document.getElementById("author") as HTMLInputElement
const dbDump = document.getElementById("output") as HTMLParagraphElement

submitButton?.addEventListener("click", (e) => {
    e.preventDefault()
    const book: Book = {
        title: titleInput?.value ?? "",
        author: authorInput?.value ?? ""
    }
    insertDataWithTransaction(BOOKS_STORE_NAME, [book], updateUi)
})

openDatabase()

function openDatabase () {
    const openRequest = indexedDB.open("POC-Database", 1)

    openRequest.onsuccess = ((event) => {
        const request = event.target as IDBOpenDBRequest
        db = request.result
        console.log(`Database ${db.name} version ${db.version} contains ${db.objectStoreNames.length} stores`)
        updateUi()
    })

    openRequest.onerror = ((event) => {
        const request = event.target as IDBOpenDBRequest
        console.log("Rethrowing...", request.error?.name)
        throw request.error
    })

    openRequest.onupgradeneeded = (event) => {
        // Version change
        const request = event.target as IDBOpenDBRequest
        db = request.result

        if(!db.objectStoreNames.contains(BOOKS_STORE_NAME)) { // Makes sure no error is thrown is case objStore already exists
            const store = db.createObjectStore(BOOKS_STORE_NAME, {keyPath: "id", autoIncrement: true})
            for (const book of DEFAULT_BOOKS) {
                const insertRequest = store.add(book)
                insertRequest.onsuccess = (event) => {
                    console.log("Insert result: ", (event.target as IDBRequest).result);
                }
                insertRequest.onerror = (event) => {
                    const request = event.target as IDBRequest
                    console.log("Rethrowing...", request.error?.name)
                    throw request.error
                }
            }
        }
    }

    openRequest.onblocked = (event) => {
        // If some other tab is loaded with the database, then it needs to be closed
        // before we can proceed.
        console.log("Please close all other tabs with this site open!");
    };
}

function insertDataWithTransaction(objStore: string, data: Array<any>, uiCallback: () => unknown) {
    if(!db){
        console.warn("Calling insertDataWithTransaction without opening the database connection")
        return
    }

    const transaction = db.transaction(objStore, "readwrite")
    transaction.oncomplete = (event) => {
        console.log(`Transaction complete`);
        uiCallback()
    };
    transaction.onerror = (event) => {
        const request = event.target as IDBRequest
        console.log("Rethrowing...", request.error?.name)
        throw request.error
    };

    const store = transaction.objectStore(objStore)
    for (const item of data) {
        const insertRequest = store.add(item)
        insertRequest.onsuccess = (event) => {
            console.log("Insert result: ", (event.target as IDBRequest).result);
        }
        insertRequest.onerror = (event) => {
            const request = event.target as IDBRequest
            console.log("Rethrowing...", request.error?.name)
            throw request.error
        }
    }
}

function updateUi() {
    const transaction = db!.transaction(BOOKS_STORE_NAME, "readonly")
    const getAllRequest = transaction.objectStore(BOOKS_STORE_NAME).getAll()
    getAllRequest.onsuccess = (event) => {
        while (dbDump.hasChildNodes()) {
            dbDump.removeChild(dbDump.firstChild!);
        }
        const result = (event.target as IDBRequest).result
        for (const resultElement of result) {
            const li = document.createElement("li")
            li.innerText = `${resultElement.title} by ${resultElement.author}`
            dbDump.append(li)
        }
    }
}