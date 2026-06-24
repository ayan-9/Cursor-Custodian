cmake_minimum_required(VERSION 3.16)
project(CursorCustodian LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 14)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(SOURCES
    src/main.cpp
    src/entity.cpp
    src/renderwindow.cpp
    src/player.cpp
    src/ground.cpp
    src/groundtile.cpp
)

add_executable(CursorCustodian ${SOURCES})
target_include_directories(CursorCustodian PRIVATE include)

if(WIN32)
    set(SDL2_ROOT "${CMAKE_SOURCE_DIR}/deps/SDL2" CACHE PATH "SDL2 MinGW development bundle")
    set(SDL2_IMAGE_ROOT "${CMAKE_SOURCE_DIR}/deps/SDL2_image" CACHE PATH "SDL2_image MinGW development bundle")
    set(SDL2_TTF_ROOT "${CMAKE_SOURCE_DIR}/deps/SDL2_ttf" CACHE PATH "SDL2_ttf MinGW development bundle")
    set(SDL2_MIXER_ROOT "${CMAKE_SOURCE_DIR}/deps/SDL2_mixer" CACHE PATH "SDL2_mixer MinGW development bundle")

    foreach(dep SDL2 SDL2_IMAGE SDL2_TTF SDL2_MIXER)
        if(dep STREQUAL "SDL2")
            set(root "${SDL2_ROOT}")
        elseif(dep STREQUAL "SDL2_IMAGE")
            set(root "${SDL2_IMAGE_ROOT}")
        elseif(dep STREQUAL "SDL2_TTF")
            set(root "${SDL2_TTF_ROOT}")
        else()
            set(root "${SDL2_MIXER_ROOT}")
        endif()

        if(NOT EXISTS "${root}")
            message(FATAL_ERROR
                "Missing ${dep} at ${root}. Run .\\setup.ps1 first to download dependencies.")
        endif()
    endforeach()

    set(MINGW_ARCH "x86_64-w64-mingw32")
    target_include_directories(CursorCustodian PRIVATE
        "${SDL2_ROOT}/include"
        "${SDL2_IMAGE_ROOT}/include"
        "${SDL2_TTF_ROOT}/include"
        "${SDL2_MIXER_ROOT}/include"
    )
    target_link_directories(CursorCustodian PRIVATE
        "${SDL2_ROOT}/lib"
        "${SDL2_IMAGE_ROOT}/lib"
        "${SDL2_TTF_ROOT}/lib"
        "${SDL2_MIXER_ROOT}/lib"
    )
    target_link_libraries(CursorCustodian PRIVATE
        mingw32
        SDL2main
        SDL2
        SDL2_image
        SDL2_ttf
        SDL2_mixer
    )
    set_target_properties(CursorCustodian PROPERTIES
        RUNTIME_OUTPUT_DIRECTORY "${CMAKE_SOURCE_DIR}/bin"
        OUTPUT_NAME "Cursor Custodian"
    )
else()
    target_link_libraries(CursorCustodian PRIVATE
        SDL2main SDL2 SDL2_image SDL2_ttf SDL2_mixer
    )
    set_target_properties(CursorCustodian PROPERTIES
        RUNTIME_OUTPUT_DIRECTORY "${CMAKE_SOURCE_DIR}/bin"
        OUTPUT_NAME "CursorCustodian"
    )
endif()

add_custom_command(TARGET CursorCustodian POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy_directory
        "${CMAKE_SOURCE_DIR}/res"
        "$<TARGET_FILE_DIR:CursorCustodian>/res"
    COMMENT "Copying game assets to output directory"
)

if(WIN32)
    foreach(dll_dir IN ITEMS
        "${SDL2_ROOT}/bin"
        "${SDL2_IMAGE_ROOT}/bin"
        "${SDL2_TTF_ROOT}/bin"
        "${SDL2_MIXER_ROOT}/bin"
    )
        if(EXISTS "${dll_dir}")
            file(GLOB RUNTIME_DLLS "${dll_dir}/*.dll")
            foreach(dll ${RUNTIME_DLLS})
                add_custom_command(TARGET CursorCustodian POST_BUILD
                    COMMAND ${CMAKE_COMMAND} -E copy_if_different
                        "${dll}"
                        "$<TARGET_FILE_DIR:CursorCustodian>"
                    COMMENT "Copying ${dll}"
                )
            endforeach()
        endif()
    endforeach()
endif()
